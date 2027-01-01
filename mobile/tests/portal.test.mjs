import test from 'node:test';
import assert from 'node:assert/strict';
import {demoPortal} from '../src/lib/demo.ts';
import {sortedBookings, timeLabel, daysUntil, applicablePayments, localDate} from '../src/lib/model.ts';
import {isExternalHttpsLink, summarizePayments} from '../src/lib/payment-access.ts';

test('demo data is fictional, with no outgoing payment or WhatsApp link', ()=>{
  assert.match(demoPortal.email,/\.invalid$/);
  assert.ok(demoPortal.journeys.every(j=>j.concierge_whatsapp===null));
  assert.ok(demoPortal.journeys.every(j=>j.payments.every(p=>p.payment_link===null)));
  assert.ok(demoPortal.journeys[0].bookings.length>=5);
  assert.ok(demoPortal.lockedJourneys.every(j=>j.payment_link===null && !demoPortal.journeys.some(open=>open.id===j.trip_id)));
});
test('separately invoiced travellers do not owe shared or other traveller invoices', ()=>{
  const template=demoPortal.journeys[0].payments[0];
  const shared={...template,id:'shared',client_id:null};
  const mine={...template,id:'mine',client_id:'A'};
  const other={...template,id:'other',client_id:'B'};
  assert.deepEqual(applicablePayments([shared,mine,other],'A'),[mine]);
  assert.deepEqual(applicablePayments([shared,mine,other],'C'),[shared]);
  assert.deepEqual(applicablePayments([other],'A'),[]);
});
test('bookings order by local destination date and time', ()=>{
  const items=sortedBookings([...demoPortal.journeys[0].bookings].reverse());
  assert.equal(items[0].title,'VIP airport arrival');
  assert.equal(timeLabel('13:30'),'1:30 PM');
  assert.equal(timeLabel(null),'Time to be confirmed');
  assert.equal(daysUntil(demoPortal.journeys[0].start_date),Math.round((Date.parse(demoPortal.journeys[0].start_date+'T00:00:00Z')-Date.parse(localDate()+'T00:00:00Z'))/86400000));
});
test('correct deposit and outstanding balance, without mixing currencies', ()=>{
  const s=summarizePayments([...demoPortal.journeys[0].payments,{amount:100,amount_paid:40,currency:'EUR'}]);
  assert.equal(s.depositMet,false);
  assert.deepEqual(s.currencies.map(c=>[c.currency,c.outstanding]),[['EUR',60],['USD',1600]]);
});
test('external links must use HTTPS, not scripts or embedded credentials', ()=>{
  assert.equal(isExternalHttpsLink('https://example.invalid/pay'),true);
  assert.equal(isExternalHttpsLink('javascript:alert(1)'),false);
  assert.equal(isExternalHttpsLink('https://user:pass@example.invalid'),false);
});

import {refreshTables, isRequestAccessError} from '../src/lib/security-policy.ts';
test('isolated preview listens only to private client_sync; normal build keeps existing signals', ()=>{
  assert.deepEqual(refreshTables(true), ['client_sync']);
  assert.ok(refreshTables(false).includes('client_sync'));
  assert.ok(refreshTables(false).includes('itinerary_items'));
  assert.ok(refreshTables(false).includes('trip_clients'));
});
test('permission loss triggers refetch error handling', ()=>{
  assert.equal(isRequestAccessError('42501',400),true);
  assert.equal(isRequestAccessError(undefined,403),true);
  assert.equal(isRequestAccessError('unknown',500),false);
});

import { groupExperiences } from '../src/lib/collections.ts';
import { experiencePrice } from '../src/lib/model.ts';
import { conciergeLink } from '../src/lib/concierge-contact.ts';
test('collection order is fixed, rows are chronological and inactive cards stay hidden', ()=>{
  const base=demoPortal.experiences[0];
  const rows=[
    {...base,id:'v',category:'The Voyage Collection',created_at:'2026-01-01',active:true},
    {...base,id:'later',category:'The Celebration Collection',created_at:'2026-02-01',active:true},
    {...base,id:'earlier',category:'The Celebration Collection',created_at:'2026-01-01',active:true},
    {...base,id:'hidden',category:'The Island Collection',active:false}
  ];
  const groups=groupExperiences(rows);
  assert.deepEqual(groups.map(g=>g.name),['The Celebration Collection','The Voyage Collection']);
  assert.deepEqual(groups[0].entries.map(e=>e.id),['earlier','later']);
});
test('missing prices and zero are on request; positive prices use their currency', ()=>{
  assert.equal(experiencePrice(null,'USD'),'Price on request');
  assert.equal(experiencePrice(0,'USD'),'Price on request');
  assert.match(experiencePrice(125,'USD'),/125/);
});
test('default concierge is available, dedicated international numbers remain supported', ()=>{
  assert.equal(conciergeLink(), 'https://wa.me/17215840828');
  assert.equal(conciergeLink('+590 690 123 456'), 'https://wa.me/590690123456');
  assert.equal(conciergeLink(''), 'https://wa.me/17215840828');
  assert.equal(conciergeLink('https://untrusted.invalid'), 'https://wa.me/17215840828');
});

import { canRequestDeletion, isDuplicateDeletion, isAuthenticatedApiFailure, KEPT_ITEMS, DELETED_ITEMS, RESTRICTED_NOTE, DELETION_URL } from '../src/lib/account-deletion.ts';
test('pending and completed deletion requests cannot be resubmitted', ()=>{
  assert.equal(canRequestDeletion(null),true);
  assert.equal(canRequestDeletion('withdrawn'),true);
  assert.equal(canRequestDeletion('declined'),true);
  assert.equal(canRequestDeletion('pending'),false);
  assert.equal(canRequestDeletion('completed'),false);
});
test('duplicate request is treated as pending, not a generic refusal', ()=>{
  assert.equal(isDuplicateDeletion('23505',400),true);
  assert.equal(isDuplicateDeletion(undefined,409),true);
  assert.equal(isDuplicateDeletion('42501',403),false);
});
test('auth failure only clears a current authenticated API session, not an incorrect password or denied resource', ()=>{
  assert.equal(isAuthenticatedApiFailure('/rest/v1/account_deletion_requests',401,'session-jwt'),true);
  assert.equal(isAuthenticatedApiFailure('/storage/v1/object/sign/trip-files',401,'session-jwt'),true);
  assert.equal(isAuthenticatedApiFailure('/auth/v1/token',401,'session-jwt'),false);
  assert.equal(isAuthenticatedApiFailure('/rest/v1/trips',403,'session-jwt'),false);
  assert.equal(isAuthenticatedApiFailure('/rest/v1/trips',401,null),false);
});
test('policy links and accounting wording match the handover', ()=>{
  assert.equal(DELETION_URL,'https://goldenkeyjourney.com/delete-account');
  assert.ok(KEPT_ITEMS.some(item=>item.includes('for as long as accounting and tax law require')));
  assert.equal(DELETED_ITEMS.length,7);
  assert.equal(KEPT_ITEMS.length,6);
  assert.ok(KEPT_ITEMS.some(item=>item.includes('your profile without your name and contact details')));
  assert.ok(/passport/.test(RESTRICTED_NOTE) && /medical/.test(RESTRICTED_NOTE));
});
