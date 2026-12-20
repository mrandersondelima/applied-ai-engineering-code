Feature: Digital wallet payment
  Scenario: Customer pays with a digital wallet within the deadline
    Given the customer has a pending order of $120.00
    When they choose the wallet and confirm the payment within 30 minutes
    Then the order changes to "Paid"
    And the customer receives a confirmation email
