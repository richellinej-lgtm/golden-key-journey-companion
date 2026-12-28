import * as React from 'react'
import { BrandLayout, Details, Note, Paragraph, greeting } from './layout'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  amount?: string
  invoice?: string
  journey?: string
  receivedOn?: string
  reference?: string
  balance?: string
}

const PaymentConfirmationEmail = ({ name, amount, invoice, journey, receivedOn, reference, balance }: Props) => (
  <BrandLayout preview="Your payment has been received and verified" heading="Payment received">
    <Paragraph>{greeting(name)}</Paragraph>
    <Paragraph>Thank you. Golden Key Concierge has received and verified your payment. Please keep this email for your records.</Paragraph>
    <Details
      rows={[
        ['Amount received', amount],
        ['For', invoice],
        ['Journey', journey],
        ['Received on', receivedOn],
        ['Reference', reference],
        ['Remaining balance', balance],
      ]}
    />
    <Note>If any detail looks incorrect, reply to this email or message your concierge on WhatsApp and we will look into it straight away.</Note>
  </BrandLayout>
)

export const template = {
  component: PaymentConfirmationEmail,
  subject: 'Payment received — Golden Key Privé',
  displayName: 'Payment confirmation',
  previewData: {
    name: 'Amelia Sample',
    amount: 'USD 2,500.00',
    invoice: 'Deposit — villa and private charter',
    journey: 'The Golden Escape — Sample Journey',
    receivedOn: '27 December 2026',
    reference: 'SAMPLE-0001',
    balance: 'USD 2,500.00',
  },
} satisfies TemplateEntry
