import * as React from 'react'
import { BrandLayout, Code, Note, Paragraph } from './layout'

interface ReauthenticationEmailProps {
  token: string
}

export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <BrandLayout preview="Your Golden Key Privé verification code" heading="Your verification code">
    <Paragraph>Enter this code to confirm it is you:</Paragraph>
    <Code>{token}</Code>
    <Note>The code expires shortly. If you did not ask for it, you may ignore this email.</Note>
  </BrandLayout>
)

export default ReauthenticationEmail
