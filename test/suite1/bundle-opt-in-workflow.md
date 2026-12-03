# Test: Bundle Opt-In Workflow

## Scenario: Add customer balance, opt-in to MI bundle via USSD, and verify in CCAT

**Preconditions:**
- USSD Open Code Tool is accessible



**Part 1: Opt-in to MI Bundle via USSD Open Code Tool**

1. Navigate to USSD Open Code Tool

    - Goto: https://172.21.36.115/occontrolpanel/index.php?w=user/login
    - If the "Your connection is not private" page is displayed:
        - Click: Advanced
        - Click: Proceed to 172.21.36.115 (unsafe)
    - Otherwise, continue to the next step
    - Wait for the Open Code Tool login page to load
    - Verify: Open Code Tool login page is displayed successfully


2. Log in to USSD Open Code Tool
    - fill: username field ** USSD_USER from env **
    - fill: password field ** USSD_PASSWORD from env **
    - click: Sign in button

3. Navigate to Network Browser section
    - Look for "Network Browser" under Services
    - Click: Network Browser

4. Search for short code 4058
    - Locate: Service Filter input field with ID `#s-filter-all`
    - Click: Service Filter input field to focus
    - Clear: Any existing text in the field
    - Type slowly: ** USSD_SHORTCODE from env ** (enter `4058`)
    - Wait: 1500ms for the results grid to filter and update
    - Verify: Service containing code 4058 is displayed in the search results (should show matching rows in the table)

5. View service details
    - Locate: First row in the services table (should contain code 4058 after filtering)
    - Find: "View" link/button in the Command column of that row
    - Click: View button/link (this may open a details viewer or reveal additional options on the same page)
    - Wait: 1000ms for any UI updates
    - Verify: Service details are displayed (may appear as inline details, modal, or expanded row)

6. Test short code 4058
    - After viewing service details, look for a Test button or Test link on the page
    - Alternative: Return to the Network Browser and locate the Test button/link in the Command column of the row containing short code 4058
    - If Test button is available:
        - Click: Test button/link
        - Wait: for the test execution page to load
        - Verify: Short code 4058 test page is displayed successfully
    - If Test button is not available:
        - Note: This step may be optional depending on the service configuration

7. Enter subscriber MSISDN and send request
    - On the service details page or after clicking View, locate the MSISDN input field
    - Possible selectors: `input[name*="msisdn"]`, `input[placeholder*="MSISDN"]`, `input[name*="phone"]`
    - Fallback: If the MSISDN field is not found, use the first visible text input field on the page
    - Type: ** CCAT_MSISIDN from env ** (enter `1030215313`)
    - Look for: Send button on the same page/form
    - Click: Send button to submit the USSD request
    - Wait: 2000ms for the USSD request to be processed and response to appear
    - Verify: A response for short code 4058 is displayed (may show menu options or confirmation message)

8. Select menu option 4
    - Locate the input field below the displayed menu options
    - Type: 4
    - Click: Send
    - Wait for the next menu or response to be displayed
    - Verify: The request is processed successfully and the next screen is displayed

9. Select menu option 3
    - Locate the input field below the displayed menu options
    - Type: 3
    - Click: Send
    - Wait for the next menu or response to be displayed
    - Verify: The request is processed successfully and the next screen is displayed

10. Confirm subscription
    - Locate the input field below the displayed menu options
    - Type: 1
    - Click: Send
    - Wait for the confirmation request to be processed
    - Verify: Subscription confirmation is completed successfully and a success message or final response is displayed


**Expected Results:**

- Part 1:
    * The subscription request is completed successfully.
    * The following message is displayed:

    "بنجاح تم الاشتراك في اكستريم نت 30ج 1100MB"

