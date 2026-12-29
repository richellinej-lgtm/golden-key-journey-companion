import { registerWorkflows } from "@lovable.dev/workflows-sdk";
import { journeyEmails } from "./journey-emails";

// The daily schedule (journeyEmailsSchedule) is added to `triggers` only once the owner approves publishing Phase 3.
export default registerWorkflows({ workflows: [journeyEmails] });
