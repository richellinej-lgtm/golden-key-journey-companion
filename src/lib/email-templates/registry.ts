import type { ComponentType } from 'react'
import { template as welcome } from './welcome'
import { template as paymentConfirmation } from './payment-confirmation'
import { template as accessActivated } from './access-activated'
import { template as itineraryUpdate } from './itinerary-update'
import { template as requestAcknowledgement } from './request-acknowledgement'
import { template as deletionConfirmation } from './deletion-confirmation'
import { template as journeySevenDays } from './journey-seven-days'
import { template as journeyTomorrow } from './journey-tomorrow'
import { template as journeyArrival } from './journey-arrival'
import { template as journeyReview } from './journey-review'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'welcome': welcome,
  'payment-confirmation': paymentConfirmation,
  'access-activated': accessActivated,
  'itinerary-update': itineraryUpdate,
  'request-acknowledgement': requestAcknowledgement,
  'deletion-confirmation': deletionConfirmation,
  'journey-seven-days': journeySevenDays,
  'journey-tomorrow': journeyTomorrow,
  'journey-arrival': journeyArrival,
  'journey-review': journeyReview,
}
