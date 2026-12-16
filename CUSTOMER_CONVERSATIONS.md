# Customer Conversations


## Conversation 1 — Priti Singh, Associate Software Engineer at Fibonce Tech Solutions
- **Approximate monthly LLM spend:** $30–$50/month
- **Direct quotes:**
  1. "I mostly use GPT-4o and GPT-4o mini for coding and testing. My monthly spending is around $30–$50."
  2. "Yes, I've tried cheaper models, especially for simple tasks. But sometimes the quality isn't good enough, so I switch back to a more powerful model."
  3. "The biggest problem is that API usage changes every month. Sometimes a small code change increases token usage without me realizing it."
  4. "It should show actual cost comparisons and explain whether the cheaper model can deliver similar results."
- **Most surprising thing they said:** Even at $30–$50/month, developers switch back to expensive models because they don't trust whether a cheaper model will hold up on quality.
- **What it changed in the product:** Reinforced showing the **Top 3 model options** side-by-side with explicit quality tiers and a 1-sentence reason, plus honest low-savings messaging for <$50/mo users.

## Conversation 2 — Omkar Mane, Digital Marketing Executive at Bloopa Marketing and Events (Freelance)
- **Approximate monthly LLM spend:** $10–$30/month
- **Direct quotes:**
  1. "I mostly use ChatGPT and Gemini for content ideas, ad copies, campaign planning, and marketing automation. I also experiment with APIs when connecting AI with n8n workflows."
  2. "For basic tasks like generating captions, WhatsApp messages, and reports, I don't think an expensive model is always necessary. I haven't explored prompt caching deeply, but I'm interested in using it in automation workflows."
  3. "The biggest challenge is predicting usage when automation workflows run repeatedly... the number of API calls can increase quickly."
  4. "If a cheaper model can deliver similar results, I'd happily consider switching."
- **Most surprising thing they said:** Non-engineering automation builders (n8n + WhatsApp workflows) struggle to predict monthly API bills because repeated workflow runs multiply calls silently.
- **What it changed in the product:** Validated the **plain-English intake** box so non-engineers running n8n/automation workflows can describe their setup without knowing token counts.

## Conversation 3 — Manish Potdar, Quality Analyst at Webwide IT Solutions LLP
- **Approximate monthly LLM spend:** $5–$15/month
- **Direct quotes:**
  1. "I mostly use ChatGPT and Gemini for understanding test scenarios, writing test cases, debugging errors, and generating test data."
  2. "For simple tasks like generating test cases or writing basic test scripts, I don't think I need an expensive model. I haven't worked much with prompt caching or batching yet."
  3. "The difficult part is understanding how many tokens are consumed when I provide large requirements, test scenarios, or code snippets."
  4. "In software testing, incorrect test cases or scripts can create problems, so output quality matters a lot."
- **Most surprising thing they said:** Users don't know how many tokens a large requirement or code snippet consumes, and multiple retry attempts silently multiply their cost.
- **What it changed in the product:** Confirmed the need for `qualityRequirement` (*Must stay frontier* vs *Good enough* vs *Cheapest that works*) so QA/code tasks never get blindly downgraded to a weak model.
