import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { supabaseServer } from "@/lib/supabaseServer";

function formatDate(date) {
  return `20${date.substring(0,2)}-${date.substring(2,4)}-${date.substring(4,6)}`;
}

function parseMT950(text, userId) {
  const lines = text.split("\n");
  const transactions = [];

  for (let rawLine of lines) {
    const line = rawLine.trim();

    if (line.startsWith(":61:")) {
      const content = line.substring(4);

      const valueDate = content.substring(0, 6);
      const debitCredit = content[10];

      const amountMatch = content.match(/[CD](\d+,\d+)/);
      const amount = amountMatch
        ? parseFloat(amountMatch[1].replace(",", "."))
        : 0;

      const reference = content.substring(21);

      const transactionId =
        valueDate + "_" + debitCredit + "_" + amount + "_" + reference;

      transactions.push({
        user_id: userId,
        transaction_id: transactionId,
        value_date: formatDate(valueDate),
        type: debitCredit === "D" ? "DEBIT" : "CREDIT",
        amount,
        currency: "INR",
        reference,
        raw_line: line,
      });
    }
  }

  return transactions;
}

export async function POST(req) {
  const authHeader = req.headers.get("authorization");

  if (!authHeader) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = authHeader.replace("Bearer ", "");

  // Verify user token with auth client
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(token);

  if (userError || !user) {
    return NextResponse.json({ error: "Invalid user" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file");

  if (!file) {
    return NextResponse.json({ error: "File required" }, { status: 400 });
  }

  const text = await file.text();
  const transactions = parseMT950(text, user.id);

  // Use service role key to bypass RLS for insert
  const { error } = await supabaseServer
    .from("transactions")
    .upsert(transactions, {
      onConflict: "user_id,transaction_id",
      ignoreDuplicates: true,
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    processed: transactions.length,
  });
}