# Adaptations for the international edition

This repository is the English edition of the code for *Applied AI Engineering*. Besides translating comments, identifiers, file names, prompts and sample data, the examples were adapted to an international (US-oriented) audience. All the code was re-tested after the adaptation.

## Regulation, identifiers and currency

- LGPD → GDPR and CCPA (DPIA references follow GDPR Art. 35).
- CPF → SSN, CNPJ → EIN (validators, masks and redaction regexes updated; test values are fictitious).
- R$ → US$ in costs, thresholds and examples; dates use m/d and English ordinals; locale `en-US`; region `us`.
- Phone numbers, ZIP codes and crisis lines follow US formats (for example 988 / 911).

## Chapter notes

- **Chapter 2:** EIN plausibility check; chat roles `agent` / `customer`; tickets repository is an in-memory stub (`src/repos/tickets.mjs`); `.env.example` replaces `.env`.
- **Chapter 3:** ZIP lookup uses the Zippopotam.us API; the CRM (`src/crm/crmApi.ts`) and ERP (`src/legacy/erpAdapter.ts`) are in-memory stubs.
- **Chapter 4:** LangGraph state key renamed to `steps` (the node is called `plan`; LangGraph forbids a state key with the same name as a node).
- **Chapter 7:** wallet / bank-transfer examples; `resolveDeadline` reads US dates (m/d) and ordinals.
- **Chapter 8:** SSN mask, EIN, US$ thresholds, SSE event `fail`.
- **Chapter 9:** `ssnValid`, ZIP, `estimateTokens` uses ~4 characters per token (English); extraction fields `type`, `order`, `urgency`.
- **Chapter 10:** `income_k`, adverse-action notices, GDPR / CCPA, US phone and SSN regexes.
- **Chapter 11:** company renamed LiveBase; English table and column names.
- **Chapter 12:** W-2 / 1099 examples.
