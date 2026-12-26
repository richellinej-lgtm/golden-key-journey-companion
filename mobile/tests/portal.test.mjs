import test from 'node:test';
import assert from 'node:assert/strict';
import {demoPortal} from '../src/lib/demo.ts';
import {sortedBookings, timeLabel, daysUntil} from '../src/lib/model.ts';
import {isExternalHttpsLink, summarizePayments} from '../src/lib/payment-access.ts';

test('demo data is fictional, with no outgoing payment or WhatsApp link', ()=>{
  assert.match(demoPortal.email,/\.invalid$/);
  assert.ok(demoPortal.journeys.every(j=>j.concierge_whatsapp===null));
  assert.ok(demoPortal.journeys.every(j=>j.payments.every(p=>p.payment_link===null)));
  assert.ok(demoPortal.journeys[0].bookings.length>=5);
});
test('bookings order by local destination date and time', ()=>{
  const items=sortedBookings([...demoPortal.journeys[0].bookings].reverse());
  assert.equal(items[0].title,'VIP airport arrival');
  assert.equal(timeLabel('13:30'),'1:30 PM');
  assert.equal(timeLabel(null),'Time to be confirmed');
  assert.equal(daysUntil(demoPortal.journeys[0].start_date),44);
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
