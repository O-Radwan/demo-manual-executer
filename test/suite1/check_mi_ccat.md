# Test: Bundle Opt-In Workflow

## Scenario: Add customer balance, opt-in to MI bundle via USSD, and verify in CCAT

**Preconditions:**
- CCAT application is running
- Test user exists in the active environment
- The configured test customer exists and is active

**Steps:**
1. Open CCAT application
   - goto: https://ccat-helm-ccat.apps.ocp-test.internal.eg.vodafone.com/ccat/login

2. Log in as the configured user
   - fill: username field (find via accessibility snapshot)
   - fill: password field (from env)
   - click: login button

3. Search for the customer using MSISDN
   - fill: search field with MSISDN value
   - press: Enter
   - wait for subscriber profile page to load


4. Verify subscriber profile page is displayed
   - assertVisible: subscriber profile section

5. Access Customer Care menu.
   - Click the Customer Care button/link from the left-side navigation panel.
   - Wait until the Customer Care submenu items become visible.

6. Navigate to Customer Balances
   - click: Product View option


**Expected Results:**

- Part 1:
    *  * The product "Extreme Net Bundle 30LE 1100MB" is displayed under All Subscriber Bundles



