// Les mails et l'agenda disent « copié » dans une notification : il leur faut de quoi la montrer.
import * as cards from "@/components/agents/result-cards";
import { FeedbackProvider } from "@/components/ui/feedback";

export const MailCard = (props: any) => <FeedbackProvider><cards.MailCard {...props} /></FeedbackProvider>;
export const AgendaCard = (props: any) => <FeedbackProvider><cards.AgendaCard {...props} /></FeedbackProvider>;
