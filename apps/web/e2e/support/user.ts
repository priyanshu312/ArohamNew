// The one test customer. Every row it creates in the (production) database is
// easy to find and clean up by this email or the "E2E Test" name.
export const E2E_USER = {
  email: 'e2e.customer@example.com',
  name: 'E2E Test Customer',
  otp: '111111', // backend runs with ALLOW_MOCK_AUTH / OTP_FORCE_MOCK locally
}
export const AUTH_STATE = 'e2e/.auth/customer.json'
