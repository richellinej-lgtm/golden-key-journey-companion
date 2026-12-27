import * as React from 'react'
import { Action, BrandLayout, Note, Paragraph } from './layout'

interface RecoveryEmailProps {
  siteName?: string
  confirmationUrl: string
}

export const RecoveryEmail = ({ confirmationUrl }: RecoveryEmailProps) => (
  <BrandLayout preview="Reset your Golden Key Privé password" heading="Reset your password">
    <Paragraph>We received a request to reset the password for your Golden Key Privé account. Choose a new password with the button below.</Paragraph>
    <Action href={confirmationUrl} label="Choose a new password" />
    <Note>If you did not ask for this, you may ignore this email. Your password stays as it is.</Note>
  </BrandLayout>
)

export default RecoveryEmail
