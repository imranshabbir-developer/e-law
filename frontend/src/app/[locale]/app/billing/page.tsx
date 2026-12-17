"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemedSelect } from "@/components/ui/themed-select";
import { ThemedDateField } from "@/components/ui/themed-date";
import { PageLoader } from "@/components/ui/page-loader";
import { StatCard } from "@/components/ui/stat-card";

type Dash = {
  agreements: number;
  invoices: number;
  invoice_total: string;
  payments_total: string;
  outstanding: string;
  expenses_total: string;
};

export default function BillingPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"agreements" | "invoices" | "expenses">("agreements");

  const { data: dash, isLoading } = useQuery({
    queryKey: ["billing-dash"],
    queryFn: () => api<Dash>("/api/billing/dashboard/"),
  });
  const { data: clients } = useQuery({
    queryKey: ["client-accounts"],
    queryFn: () =>
      api<{ results: { id: number; name: string }[] }>("/api/clients/accounts/?page_size=100"),
  });
  const { data: cases } = useQuery({
    queryKey: ["cases-mini"],
    queryFn: () =>
      api<{ results: { id: number; title: string }[] }>("/api/cases/?page_size=100"),
  });
  const { data: agreements } = useQuery({
    queryKey: ["fee-agreements"],
    queryFn: () =>
      api<{
        results: {
          id: number;
          title: string;
          fee_type: string;
          total_amount: string;
          status: string;
          client_name: string;
          paid_total: string;
          currency: string;
        }[];
      }>("/api/billing/agreements/?page_size=50"),
  });
  const { data: invoices } = useQuery({
    queryKey: ["invoices"],
    queryFn: () =>
      api<{
        results: {
          id: number;
          number: string;
          client_name: string;
          amount: string;
          tax_amount: string;
          total: string;
          paid_amount: string;
          status: string;
          issue_date: string;
        }[];
      }>("/api/billing/invoices/?page_size=50"),
  });
  const { data: expenses } = useQuery({
    queryKey: ["expenses"],
    queryFn: () =>
      api<{
        results: {
          id: number;
          category: string;
          amount: string;
          spent_on: string;
          description: string;
          case_title?: string;
        }[];
      }>("/api/billing/expenses/?page_size=50"),
  });

  const agreementForm = useForm({
    defaultValues: {
      title: "",
      client_account: "",
      case: "",
      fee_type: "professional",
      total_amount: "",
      installment_count: "1",
      notes: "",
    },
  });
  const invoiceForm = useForm({
    defaultValues: {
      client_account: "",
      case: "",
      fee_agreement: "",
      issue_date: new Date().toISOString().slice(0, 10),
      due_date: "",
      amount: "",
      tax_amount: "0",
      description: "",
    },
  });
  const paymentForm = useForm({
    defaultValues: { invoice_id: "", amount: "", paid_on: new Date().toISOString().slice(0, 10), method: "cash", reference: "" },
  });
  const expenseForm = useForm({
    defaultValues: {
      category: "court_fee",
      amount: "",
      spent_on: new Date().toISOString().slice(0, 10),
      description: "",
      case: "",
      reimbursable: true,
    },
  });

  const createAgreement = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api("/api/billing/agreements/", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Fee agreement saved");
      agreementForm.reset();
      qc.invalidateQueries({ queryKey: ["fee-agreements"] });
      qc.invalidateQueries({ queryKey: ["billing-dash"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const createInvoice = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api("/api/billing/invoices/", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Invoice issued");
      invoiceForm.reset({
        client_account: "",
        case: "",
        fee_agreement: "",
        issue_date: new Date().toISOString().slice(0, 10),
        due_date: "",
        amount: "",
        tax_amount: "0",
        description: "",
      });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["billing-dash"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const createPayment = useMutation({
    mutationFn: (payload: { invoice_id: string; body: Record<string, unknown> }) =>
      api(`/api/billing/invoices/${payload.invoice_id}/payments/`, {
        method: "POST",
        body: JSON.stringify(payload.body),
      }),
    onSuccess: () => {
      toast.success("Payment recorded");
      paymentForm.reset({
        invoice_id: "",
        amount: "",
        paid_on: new Date().toISOString().slice(0, 10),
        method: "cash",
        reference: "",
      });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["billing-dash"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const createExpense = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api("/api/billing/expenses/", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      toast.success("Expense logged");
      expenseForm.reset({
        category: "court_fee",
        amount: "",
        spent_on: new Date().toISOString().slice(0, 10),
        description: "",
        case: "",
        reimbursable: true,
      });
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["billing-dash"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Agreements" value={String(dash?.agreements ?? 0)} />
        <StatCard label="Invoices" value={String(dash?.invoices ?? 0)} />
        <StatCard label="Billed" value={`PKR ${dash?.invoice_total ?? "0"}`} />
        <StatCard label="Received" value={`PKR ${dash?.payments_total ?? "0"}`} />
        <StatCard label="Outstanding" value={`PKR ${dash?.outstanding ?? "0"}`} />
      </div>
      <p className="text-2xs text-muted-foreground">
        Fees are firm/admin only — not visible on the client portal. Expenses total: PKR{" "}
        {dash?.expenses_total ?? "0"}
      </p>

      <div className="flex gap-1">
        {(["agreements", "invoices", "expenses"] as const).map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "default" : "outline"}
            onClick={() => setTab(t)}
          >
            {t}
          </Button>
        ))}
      </div>

      {tab === "agreements" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>New fee / retainer agreement</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                className="grid gap-2"
                onSubmit={agreementForm.handleSubmit((v) =>
                  createAgreement.mutate({
                    title: v.title,
                    client_account: Number(v.client_account),
                    case: v.case ? Number(v.case) : null,
                    fee_type: v.fee_type,
                    total_amount: v.total_amount,
                    installment_count: Number(v.installment_count || 1),
                    notes: v.notes,
                  })
                )}
              >
                <div>
                  <Label>Title</Label>
                  <Input {...agreementForm.register("title", { required: true })} />
                </div>
                <div>
                  <Label>Client</Label>
                  <Controller
                    control={agreementForm.control}
                    name="client_account"
                    rules={{ required: true }}
                    render={({ field }) => (
                      <ThemedSelect
                        value={field.value}
                        onChange={field.onChange}
                        options={(clients?.results || []).map((c) => ({
                          value: String(c.id),
                          label: c.name,
                        }))}
                      />
                    )}
                  />
                </div>
                <div>
                  <Label>Case (optional)</Label>
                  <Controller
                    control={agreementForm.control}
                    name="case"
                    render={({ field }) => (
                      <ThemedSelect
                        value={field.value}
                        onChange={field.onChange}
                        options={(cases?.results || []).map((c) => ({
                          value: String(c.id),
                          label: c.title,
                        }))}
                        placeholder="Optional"
                      />
                    )}
                  />
                </div>
                <div>
                  <Label>Fee type</Label>
                  <Controller
                    control={agreementForm.control}
                    name="fee_type"
                    render={({ field }) => (
                      <ThemedSelect
                        value={field.value}
                        onChange={field.onChange}
                        options={[
                          { value: "professional", label: "Professional" },
                          { value: "retainer", label: "Retainer" },
                          { value: "appearance", label: "Appearance" },
                          { value: "misc", label: "Misc" },
                        ]}
                      />
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Total PKR</Label>
                    <Input type="number" step="0.01" {...agreementForm.register("total_amount", { required: true })} />
                  </div>
                  <div>
                    <Label>Installments</Label>
                    <Input type="number" {...agreementForm.register("installment_count")} />
                  </div>
                </div>
                <div>
                  <Label>Notes</Label>
                  <Textarea {...agreementForm.register("notes")} />
                </div>
                <Button type="submit">Save agreement</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Agreements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(agreements?.results || []).map((a) => (
                <div key={a.id} className="rounded border border-border px-2.5 py-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold">{a.title}</span>
                    <Badge tone="muted">{a.fee_type}</Badge>
                    <Badge>{a.status}</Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {a.client_name} · {a.currency} {a.total_amount} · paid {a.paid_total}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "invoices" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Issue invoice</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                className="grid gap-2"
                onSubmit={invoiceForm.handleSubmit((v) =>
                  createInvoice.mutate({
                    client_account: Number(v.client_account),
                    case: v.case ? Number(v.case) : null,
                    fee_agreement: v.fee_agreement ? Number(v.fee_agreement) : null,
                    issue_date: v.issue_date,
                    due_date: v.due_date || null,
                    amount: v.amount,
                    tax_amount: v.tax_amount || 0,
                    description: v.description,
                  })
                )}
              >
                <div>
                  <Label>Client</Label>
                  <Controller
                    control={invoiceForm.control}
                    name="client_account"
                    rules={{ required: true }}
                    render={({ field }) => (
                      <ThemedSelect
                        value={field.value}
                        onChange={field.onChange}
                        options={(clients?.results || []).map((c) => ({
                          value: String(c.id),
                          label: c.name,
                        }))}
                      />
                    )}
                  />
                </div>
                <div>
                  <Label>Agreement (optional)</Label>
                  <Controller
                    control={invoiceForm.control}
                    name="fee_agreement"
                    render={({ field }) => (
                      <ThemedSelect
                        value={field.value}
                        onChange={field.onChange}
                        options={(agreements?.results || []).map((a) => ({
                          value: String(a.id),
                          label: a.title,
                        }))}
                        placeholder="Optional"
                      />
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Issue date</Label>
                    <Controller
                      control={invoiceForm.control}
                      name="issue_date"
                      render={({ field }) => (
                        <ThemedDateField value={field.value} onChange={field.onChange} />
                      )}
                    />
                  </div>
                  <div>
                    <Label>Amount</Label>
                    <Input type="number" step="0.01" {...invoiceForm.register("amount", { required: true })} />
                  </div>
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea {...invoiceForm.register("description")} />
                </div>
                <Button type="submit">Issue</Button>
              </form>
              <form
                className="mt-4 grid gap-2 border-t border-border pt-3"
                onSubmit={paymentForm.handleSubmit((v) =>
                  createPayment.mutate({
                    invoice_id: v.invoice_id,
                    body: {
                      amount: v.amount,
                      paid_on: v.paid_on,
                      method: v.method,
                      reference: v.reference,
                    },
                  })
                )}
              >
                <p className="text-xs font-semibold">Record payment</p>
                <Controller
                  control={paymentForm.control}
                  name="invoice_id"
                  rules={{ required: true }}
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={(invoices?.results || []).map((i) => ({
                        value: String(i.id),
                        label: `${i.number} · ${i.client_name}`,
                      }))}
                      placeholder="Invoice"
                    />
                  )}
                />
                <Input type="number" step="0.01" placeholder="Amount" {...paymentForm.register("amount", { required: true })} />
                <Controller
                  control={paymentForm.control}
                  name="paid_on"
                  render={({ field }) => (
                    <ThemedDateField value={field.value} onChange={field.onChange} />
                  )}
                />
                <Controller
                  control={paymentForm.control}
                  name="method"
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={[
                        { value: "cash", label: "Cash" },
                        { value: "bank", label: "Bank" },
                        { value: "cheque", label: "Cheque" },
                        { value: "online", label: "Online" },
                        { value: "other", label: "Other" },
                      ]}
                    />
                  )}
                />
                <Button type="submit" size="sm">
                  Add payment
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Invoices</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(invoices?.results || []).map((i) => (
                <div key={i.id} className="rounded border border-border px-2.5 py-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold">{i.number}</span>
                    <Badge>{i.status}</Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {i.client_name} · total {i.total} · paid {i.paid_amount}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "expenses" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Log expense</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                className="grid gap-2"
                onSubmit={expenseForm.handleSubmit((v) =>
                  createExpense.mutate({
                    category: v.category,
                    amount: v.amount,
                    spent_on: v.spent_on,
                    description: v.description,
                    case: v.case ? Number(v.case) : null,
                    reimbursable: v.reimbursable,
                  })
                )}
              >
                <Controller
                  control={expenseForm.control}
                  name="category"
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={[
                        { value: "court_fee", label: "Court fee" },
                        { value: "stamp", label: "Stamp" },
                        { value: "travel", label: "Travel" },
                        { value: "process", label: "Process / service" },
                        { value: "other", label: "Other" },
                      ]}
                    />
                  )}
                />
                <Input type="number" step="0.01" placeholder="Amount" {...expenseForm.register("amount", { required: true })} />
                <Controller
                  control={expenseForm.control}
                  name="spent_on"
                  render={({ field }) => (
                    <ThemedDateField value={field.value} onChange={field.onChange} />
                  )}
                />
                <Controller
                  control={expenseForm.control}
                  name="case"
                  render={({ field }) => (
                    <ThemedSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={(cases?.results || []).map((c) => ({
                        value: String(c.id),
                        label: c.title,
                      }))}
                      placeholder="Case (optional)"
                    />
                  )}
                />
                <Input placeholder="Description" {...expenseForm.register("description")} />
                <Button type="submit">Save expense</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Expenses</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(expenses?.results || []).map((e) => (
                <div key={e.id} className="rounded border border-border px-2.5 py-2 text-xs">
                  <p className="font-semibold">
                    PKR {e.amount} · {e.category}
                  </p>
                  <p className="text-muted-foreground">
                    {e.spent_on} {e.case_title ? `· ${e.case_title}` : ""} {e.description}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
