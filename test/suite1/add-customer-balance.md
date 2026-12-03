# Test: Add Customer Balance

## Scenario: Successfully add amount to customer balance for a valid customer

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
   - click: Customer Balances option

7. Verify Customer Balances page
   - assertVisible: Customer Balances page content

8. Click Add Amount button
   - click: Add Amount button

9. Enter amount 100
    - fill: amount field with "100"

10. Select Type dropdown and choose TST
    - click: Type dropdown
    - click: TST option

11. Select Code dropdown and choose TestAdjustments
    - click: Code dropdown
    - click: TestAdjustments option

12. Click Submit
    - click: Submit button

13. Enter reason in dialog
    - fill: Reason field with "test"

14. Click Save
    - click: Save button

15. Handle alert messages
    - Close alerts until success message appears

16. Verify success notification
    - assertVisible: success notification with text "Customer Balance updated"


**Expected Results:**
- Subscriber profile page displays successfully
- Customer Care menu opens successfully
- Customer Balances page opens successfully
- Amount 100 is added successfully
- Type TST is selected successfully
- Code TestAdjustments is selected successfully
- Success notification "Customer Balance updated" is displayed
