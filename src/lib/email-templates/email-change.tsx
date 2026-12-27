import * as React from 'react'
import { Action, BrandLayout, Note, Paragraph } from './layout'

interface EmailChangeEmailProps {
  siteName?: string
  oldEmail?: string
  email: string
  newEmail: string
  confirmationUrl: string
}

export const EmailChangeEmail = ({ oldEmail, email, newEmail, confirmationUrl }: EmailChangeEmailProps) => (
  <BrandLayout preview="Confirm your new email address for Golden Key Privé" heading="Confirm your new email address">
    <Paragraph>
      We received a request to change the email address of your Golden Key Privé account from {oldEmail || email} to {newEmail || 'a new address'}.
    </Paragraph>
    <Action href={confirmationUrl} label="Confirm the change" />
    <Note>If you did not ask for this change, do not confirm it and write to your concierge straight away.</Note>
  </BrandLayout>
)

export default EmailChangeEmail
