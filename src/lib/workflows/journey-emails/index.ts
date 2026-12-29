import { createWorkflow, daily, defineSchedule } from "@lovable.dev/workflows-sdk";
import { z } from "zod";
import { BUSINESS_TIME_ZONE } from "../../client-emails";
import { TIMED_SEND_HOUR } from "../../timed-emails";
import { findDueToday, sendOne } from "./steps";

export const journeyEmails = createWorkflow({
  id: "journey-emails",
  version: "v2",
  description: "Each morning, sends travellers the scheduled journey emails that belong to that day: seven days before arrival, the day before, arrival day, and the day after departure.",
  input: z.object({ onlyTripId: z.string().uuid().optional() }),
  output: z.object({ due: z.number(), sent: z.number(), heldBack: z.number(), notSent: z.number() }),
}).handler(async (ctx) => {
  const due = await ctx.step("find-due", () => findDueToday(ctx.input.onlyTripId), {
    retry: { maxAttempts: 3, backoff: "exponential", baseMs: 2000 },
    meta: {
      title: "Find today's journey emails",
      description: `Reads the journeys whose dates make an email due today, counted as calendar days in Curaçao.
- Seven days before the start, the day before the start, the start date, and the day after the end date.
- Only published journeys; drafts, archived journeys and templates are skipped.
- Only travellers whose client account is active, who have a sign-in, and whose access is granted or whose deposit is verified.
- Leaves out anyone already handled for that email and journey.
- This first-morning test reads only the explicitly approved fictional journey, even when no journey is supplied.
- Only the explicitly approved fictional account qualifies; genuine clients' sending records are untouched.`,
    },
  });
  const outcomes = await Promise.all(
    due.map((item) =>
      ctx.step(`send-${item.id}`, () => sendOne(item), {
        timeout: 240000,
        meta: {
          title: "Send one journey email",
          description: `Sends one scheduled journey email to one traveller, after checking everything again at that moment.
- Sent only on its exact day: never early and never on a later day.
- Sent at most once per traveller, journey and email; held-back and unsent emails do not consume future eligibility.
- While that email's switch is off, only the approved test addresses receive it; everyone else is listed under Not sent.
- A fictional test journey can only reach the approved test addresses.
- A traveller who unsubscribed, or whose address bounced, is skipped and listed under Not sent.
- If the email service is limiting sends, waits one minute and tries once more; a failure is listed under Not sent.`,
          group: { id: "journey-email-recipients", label: "Journey email recipients" },
        },
      }),
    ),
  );
  return {
    due: due.length,
    sent: outcomes.filter((o) => o === "sent").length,
    heldBack: outcomes.filter((o) => o === "test_mode").length,
    notSent: outcomes.filter((o) => o !== "sent" && o !== "test_mode").length,
  };
});

/**
 * The daily 9:00 check (starts between 09:00 and 09:59 America/Curacao). It is declared here but deliberately
 * NOT listed in the collection's triggers yet: it is added only when the owner approves publishing Phase 3.
 */
export const journeyEmailsSchedule = defineSchedule({
  id: "journey-emails-daily",
  workflow: journeyEmails,
  cadence: daily({ at: [TIMED_SEND_HOUR] }),
  timeZone: BUSINESS_TIME_ZONE,
  input: {},
  overlapPolicy: "skip",
});
