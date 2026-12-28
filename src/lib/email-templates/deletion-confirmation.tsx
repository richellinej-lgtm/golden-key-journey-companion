import * as React from 'react'
import { KEEP_REASONS, LEGAL_NAME, isKeepReason } from '../account-deletion'
import { BrandLayout, Note, Paragraph } from './layout'
import type { TemplateEntry } from './registry'

interface Props {
  completedOn?: string
  keptReason?: string
}

/** Same statements as deletionConfirmationEmail in src/lib/account-deletion.ts. */
const DeletionConfirmationEmail = ({ completedOn, keptReason }: Props) => (
  <BrandLayout preview="Your Golden Key Privé account has been deleted" heading="Your account has been deleted">
    <Paragraph>Hello,</Paragraph>
    <Paragraph>
      We confirm that your Golden Key Privé account was deleted{completedOn ? ` on ${completedOn}` : ''}, as you requested. Your sign-in, profile, journey assignments and experience requests have been removed.
    </Paragraph>
    <Paragraph>
      As our privacy policy explains, invoices and verified payment records are kept without your contact details for as long as accounting and tax law require.
    </Paragraph>
    {isKeepReason(keptReason) ? (
      <Paragraph>
        Some booking documents of your journey are kept for the following reason: {KEEP_REASONS[keptReason].toLowerCase()}. Golden Key Concierge manually reviews them and deletes them manually when the documented reason for retention no longer applies; deletion is not automatic.
      </Paragraph>
    ) : null}
    <Note>This is the last message we send to this address about your account. {LEGAL_NAME}</Note>
  </BrandLayout>
)

export const template = {
  component: DeletionConfirmationEmail,
  subject: 'Your Golden Key Privé account has been deleted',
  displayName: 'Account deletion confirmation',
  previewData: { completedOn: '27 December 2026', keptReason: 'supplier_contract' },
} satisfies TemplateEntry
