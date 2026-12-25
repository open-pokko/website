// Une demande d'accord qu'on peut vraiment trancher. Elle revient ensuite, pour le visiteur suivant.
import { useEffect, useState } from "react";
import { ApprovalCard } from "@/components/beautiful-ui/approval-card";
import { crew, letter } from "./data";
import { decided, tell } from "./seen";

export default function Ask() {
  const [status, setStatus] = useState("pending");
  const [input, setInput] = useState(letter);
  useEffect(() => {
    if (status === "pending") return;
    const back = setTimeout(() => setStatus("pending"), 4500);
    return () => clearTimeout(back);
  }, [status]);
  const decide = async (_: string, yes: boolean, edits?: any) => {
    if (edits) setInput(edits);
    setStatus(yes ? "approved" : "rejected");
    decided(yes);
    tell("ask", yes ? "approved" : "declined");
  };
  return <ApprovalCard agent={crew[0]} approval={{ id: "a", tool: "mail__send", title: "Send this email", details: Object.entries(input), input, status, result: status === "approved" ? `Email sent to ${input.to}` : "Nothing was sent" }} onDecide={decide} />;
}
