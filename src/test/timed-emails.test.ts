import { describe, expect, it } from "vitest";
import { EMAIL_LIVE, TEMPLATE_SWITCH, mayDeliver } from "@/lib/client-emails";
import { TIMED_KINDS, TIMED_SEND_HOUR, TIMED_TEMPLATE, addDays, destinationLine, journeySendsTimedEmails, timedDueOn, timedDueToday, timedMayReach, travellerExclusion, whatsappContact } from "@/lib/timed-emails";
import { TEMPLATES } from "@/lib/email-templates/registry";
import { BRAND } from "@/lib/email-templates/layout";
import { journeyEmailsSchedule } from "@/lib/workflows/journey-emails";
import workflows from "@/lib/workflows";

const ok = { linked: true, enabled: true, status: "granted" as const, depositMet: false };

describe("scheduled journey emails", () => {
  it("fall due seven days before arrival, the day before, on arrival day and the day after departure", () => {
    expect(timedDueOn("pre7", "2027-06-17", "2027-06-24")).toBe("2027-06-10");
    expect(timedDueOn("pre1", "2027-06-17", "2027-06-24")).toBe("2027-06-16");
    expect(timedDueOn("arrival", "2027-06-17", "2027-06-24")).toBe("2027-06-17");
    expect(timedDueOn("review", "2027-06-17", "2027-06-24")).toBe("2027-06-25");
    expect(timedDueOn("pre7", "2027-03-03", null)).toBe("2027-02-24");
    expect(timedDueOn("review", "2027-12-25", "2027-12-31")).toBe("2028-01-01");
  });
  it("are sent on their exact day only, so nothing is sent early, late or for a past journey", () => {
    expect(timedDueToday("2027-06-10", "2027-06-17", "2027-06-24")).toEqual(["pre7"]);
    expect(timedDueToday("2027-06-11", "2027-06-17", "2027-06-24")).toEqual([]);
    expect(timedDueToday("2027-06-09", "2027-06-17", "2027-06-24")).toEqual([]);
    // A journey that ended two weeks ago gets no review invitation; one starting in three days gets no 7-day email.
    expect(timedDueToday("2027-07-08", "2027-06-17", "2027-06-24")).toEqual([]);
    expect(timedDueToday("2027-06-14", "2027-06-17", "2027-06-24")).toEqual([]);
  });
  it("follow the dates stored that morning when a journey is moved", () => {
    // Arrival moved from 17 June to 20 June: 16 June is no longer the day before.
    expect(timedDueToday("2027-06-16", "2027-06-20", "2027-06-27")).toEqual([]);
    expect(timedDueToday("2027-06-19", "2027-06-20", "2027-06-27")).toEqual(["pre1"]);
    // Extended stay: the review invitation follows the new end date.
    expect(timedDueToday("2027-06-25", "2027-06-17", "2027-06-26")).toEqual([]);
    expect(timedDueToday("2027-06-27", "2027-06-17", "2027-06-26")).toEqual(["review"]);
  });
  it("send nothing for a journey without the date the email depends on", () => {
    for (const kind of TIMED_KINDS) expect(timedDueOn(kind, null, null)).toBeNull();
    expect(timedDueOn("review", "2027-06-17", null)).toBeNull();
    expect(timedDueOn("review", "2027-06-17", "2027-06-10")).toBeNull();
    expect(timedDueOn("arrival", "17 June 2027", null)).toBeNull();
    expect(addDays("2027-02-30x", 1)).toBeNull();
  });
  it("a one-day journey gets its arrival welcome that day and its review invitation the next", () => {
    expect(timedDueToday("2027-06-17", "2027-06-17", "2027-06-17")).toEqual(["arrival"]);
    expect(timedDueToday("2027-06-18", "2027-06-17", "2027-06-17")).toEqual(["review"]);
  });
  it("exclude drafts, archived (cancelled) journeys and templates", () => {
    expect(journeySendsTimedEmails({ status: "published", isTemplate: false })).toBe(true);
    expect(journeySendsTimedEmails({ status: "draft", isTemplate: false })).toBe(false);
    expect(journeySendsTimedEmails({ status: "archived", isTemplate: false })).toBe(false);
    expect(journeySendsTimedEmails({ status: "published", isTemplate: true })).toBe(false);
  });
  it("a fictional test journey reaches only the approved test addresses", () => {
    expect(timedMayReach(true, "a.real.client@example.com")).toBe(false);
    expect(timedMayReach(true, "Richellinej+EmailTest@gmail.com")).toBe(true);
    expect(timedMayReach(true, null)).toBe(false);
    expect(timedMayReach(false, "a.real.client@example.com")).toBe(true);
  });
  it("go only to active, linked travellers whose access is granted or whose deposit is verified", () => {
    expect(travellerExclusion(ok)).toBeNull();
    expect(travellerExclusion({ ...ok, status: "auto", depositMet: true })).toBeNull();
    expect(travellerExclusion({ ...ok, status: "auto", depositMet: false })).toBe("Deposit not yet verified");
    expect(travellerExclusion({ ...ok, status: "revoked", depositMet: true })).toBe("Access to this journey is revoked");
    expect(travellerExclusion({ ...ok, enabled: false })).toBe("Client account is switched off");
    expect(travellerExclusion({ ...ok, linked: false })).toBe("Client has not activated their sign-in");
  });
  it("each have their own switch, all four off, and a registered template", () => {
    expect(TIMED_KINDS).toEqual(["pre7", "pre1", "arrival", "review"]);
    for (const kind of TIMED_KINDS) {
      const template = TIMED_TEMPLATE[kind];
      expect(TEMPLATE_SWITCH[template]).toBe(kind);
      expect(EMAIL_LIVE[kind]).toBe(false);
      expect(TEMPLATES[template]).toBeDefined();
      expect(mayDeliver(template, "a.real.client@example.com")).toBe(false);
      expect(mayDeliver(template, "richellinej+emailtest@gmail.com")).toBe(true);
    }
  });
  it("switching one scheduled email on leaves the other three off", () => {
    const live = { ...EMAIL_LIVE, pre1: true };
    expect(mayDeliver("journey-tomorrow", "a.real.client@example.com", live)).toBe(true);
    for (const template of ["journey-seven-days", "journey-arrival", "journey-review"]) expect(mayDeliver(template, "a.real.client@example.com", live)).toBe(false);
  });
  it("are checked daily at 9:00 AM America/Curacao, and the daily check is not registered until the owner approves", () => {
    expect(TIMED_SEND_HOUR).toBe(9);
    expect(journeyEmailsSchedule.timeZone).toBe("America/Curacao");
    expect(JSON.stringify(workflows)).not.toContain("journey-emails-daily");
  });
  it("the review invitation uses the official Golden Key Concierge Google Review link", () => {
    expect(BRAND.reviewUrl).toBe("https://g.page/r/CWTCrkVchVFREBI/review");
  });
  it("name the destination as entered, for any destination or cruise, and use the journey's own concierge number when set", () => {
    expect(destinationLine("Sint Maarten", null)).toBe("Sint Maarten");
    expect(destinationLine("Amalfi Coast", "Italy")).toBe("Amalfi Coast, Italy");
    expect(destinationLine("Mediterranean cruise, Italy", "Italy")).toBe("Mediterranean cruise, Italy");
    expect(destinationLine("", "")).toBeUndefined();
    expect(whatsappContact("+1 (721) 584-0828")).toEqual({ url: "https://wa.me/17215840828", label: "+17215840828" });
    expect(whatsappContact(null)).toBeUndefined();
  });
});
