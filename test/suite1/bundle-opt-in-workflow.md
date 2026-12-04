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


3. Navigate to USSD SC Open Code Tool

    - Goto: https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser&m=services/vxml&a=menu_test&menu_id=10251
 
4. Enter subscriber MSISDN and send request
    - Locate the MSISDN input field (located in iframe)
    - Find visible text input element with type="text"
    - Type: **201030215313 **
    - Wait: 2 seconds
    - Click: Send button (green button)
    - Wait: 2 seconds for the USSD request to be processed
    - Verify: Response displayed with menu options (1, 2, 4)
    - Verify: Short code 4058 is shown in the session logs/results

5. Select menu option 1 (Plus69)
    - Locate the visible input field in the USSD dialog (in iframe)
    - Type: 1
    - Wait: 2 seconds
    - Click: Send button (green button)
    - Wait: 2 seconds after Send button press for server processing
    - Verify: Next menu/screen is displayed successfully

6. Select menu option 4 (Extreme packages)
    - Locate the visible input field in the USSD dialog (in iframe)
    - Clear previous value
    - Type: 4
    - Wait: 2 seconds
    - Click: Send button (green button)
    - Wait: 2 seconds after Send button press for server processing
    - Verify: Next menu/screen is displayed successfully

7. Select menu option 3 (specific package)
    - Locate the visible input field in the USSD dialog (in iframe)
    - Clear previous value
    - Type: 3
    - Wait: 2 seconds
    - Click: Send button (green button)
    - Wait: 2 seconds after Send button press for server processing
    - Verify: Next menu/screen is displayed successfully

8. Confirm subscription with option 1
    - Locate the visible input field in the USSD dialog (in iframe)
    - Clear previous value
    - Type: 1
    - Wait: 2 seconds
    - Click: Send button (green button)
    - Wait: 2 seconds after Send button press for confirmation processing
    - Wait: 2 seconds after Send button press for server processing
    - Verify: Subscription confirmation completed
    - Verify: Success message displayed: "بنجاح تم الاشتراك في اكستریم نت 30ج 1100MB"


**Expected Results:**

- Part 1:
    * The subscription request is completed successfully.
    * The following message is displayed:

    "بنجاح تم الاشتراك في اكستریم نت 30ج 1100MB"


