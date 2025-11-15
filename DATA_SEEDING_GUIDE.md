# Phase 1 Data Seeding Guide for UPSC Platform

## Overview
This guide provides instructions for seeding the database with authentic UPSC data to replace AI-generated content with verified, factual information.

## Database Structure Created

### 1. Constitutional Facts Table
Stores verified constitutional information (Articles, Amendments, Schedules, etc.)

### 2. Historical Facts Table
Stores verified historical events, movements, and dates

### 3. Economic Data Table
Stores economic policies, statistics, and schemes

### 4. Case Law Database
Stores Supreme Court and High Court landmark judgments

### 5. Enhanced UPSC Question Bank
Now tracks authentic PYQs (Previous Year Questions) with verification status

### 6. Enhanced Current Affairs
Now includes source citations and verification status

## How to Seed Data

### Option 1: Use the Seed Edge Function

Call the `seed-pyq-database` edge function with batches of data:

```javascript
// Example: Seeding PYQs
const pyqBatch = [
  {
    subject: "Polity",
    topic: "Fundamental Rights",
    question_type: "descriptive",
    question_text: "Discuss the scope and significance of Article 21 of the Indian Constitution in light of recent Supreme Court judgments.",
    correct_answer: "[Detailed answer with reference to Maneka Gandhi case, etc.]",
    explanation: "[Comprehensive explanation]",
    difficulty: "medium",
    marks: 10,
    word_limit: 150,
    pyq_year: 2023,
    pyq_paper: "GS Paper 2",
    pyq_question_number: "Q5",
    official_answer_key: "[If available from UPSC]",
    source_document: "UPSC CSE 2023 Mains Question Paper - GS Paper 2"
  },
  // ... more questions
];

const response = await fetch('YOUR_SUPABASE_URL/functions/v1/seed-pyq-database', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    batch_type: 'pyq',
    data_batch: pyqBatch
  })
});
```

### Option 2: Direct Database Insert

Use Supabase dashboard or SQL queries to insert data directly.

## Sample Data Templates

### 1. Constitutional Facts Template

```json
{
  "fact_type": "article",
  "reference_number": "Article 370",
  "title": "Temporary provisions with respect to the State of Jammu and Kashmir",
  "description": "Article 370 granted special autonomous status to Jammu and Kashmir. It was abrogated on August 5, 2019.",
  "enacted_date": "1950-01-26",
  "key_provisions": [
    "Allowed J&K to have its own constitution",
    "Parliament's powers were limited",
    "Required state government's concurrence for applying laws"
  ],
  "related_articles": ["Article 35A"],
  "related_cases": ["State of J&K v. Bakshi Gulam Mohammad (1967)"],
  "source_citation": "Constitution of India, 1950 (Original Text)"
}
```

### 2. Historical Facts Template

```json
{
  "event_name": "Quit India Movement",
  "event_type": "movement",
  "event_date": "1942-08-08",
  "event_year": 1942,
  "location": "Mumbai, India",
  "key_figures": ["Mahatma Gandhi", "Jawaharlal Nehru", "Sardar Patel"],
  "description": "Mass civil disobedience movement launched by the Indian National Congress demanding immediate independence from British rule.",
  "significance": "Marked the final phase of Indian independence struggle. Led to widespread protests and eventually contributed to British decision to leave India.",
  "related_events": ["Cripps Mission 1942", "Indian Independence 1947"],
  "source_citation": "Freedom Struggle by Bipan Chandra, NCERT Class XII History"
}
```

### 3. Case Law Template

```json
{
  "case_name": "Kesavananda Bharati v. State of Kerala",
  "case_citation": "Kesavananda Bharati v. State of Kerala (1973) 4 SCC 225",
  "court": "Supreme Court",
  "judgment_date": "1973-04-24",
  "judgment_year": 1973,
  "bench_strength": 13,
  "judges": ["Justice S.M. Sikri", "Justice A.N. Grover", "Justice K.S. Hegde"],
  "key_issue": "Whether Parliament has unlimited power to amend the Constitution",
  "judgment_summary": "The Supreme Court held that while Parliament has wide powers to amend the Constitution, it cannot alter the 'basic structure' of the Constitution.",
  "constitutional_provisions": ["Article 368", "Article 13"],
  "overruled_cases": ["Golaknath v. State of Punjab (1967)"],
  "key_principles": [
    "Basic Structure Doctrine",
    "Supremacy of Constitution",
    "Limited amending power of Parliament"
  ],
  "importance_level": "landmark",
  "source_citation": "SCC Online, Supreme Court Judgments Database"
}
```

### 4. Economic Data Template

```json
{
  "data_type": "policy",
  "title": "National Food Security Act (NFSA) 2013",
  "description": "Provides for food and nutritional security through subsidized food grains to approximately two-thirds of India's population.",
  "value": 67,
  "unit": "percentage of population",
  "year": 2013,
  "period": "2013-present",
  "source_organization": "Ministry of Consumer Affairs, Food and Public Distribution",
  "related_policies": ["Targeted Public Distribution System (TPDS)", "Mid-Day Meal Scheme"],
  "key_features": [
    "Legal entitlement to subsidized foodgrains",
    "Covers 75% of rural and 50% of urban population",
    "Provisions for pregnant women and children"
  ],
  "source_citation": "National Food Security Act, 2013 - Government of India"
}
```

## Data Sources to Use

### For PYQs (Previous Year Questions):
1. **Official UPSC Website**: Download past year question papers
2. **UPSC CSE Archives**: 2015-2024 papers
3. **PIB Press Releases**: For current affairs based questions
4. **Government of India Official Publications**

### For Constitutional Facts:
1. **Constitution of India**: Bare Act (latest edition)
2. **Ministry of Law and Justice** website
3. **Press Information Bureau (PIB)** for amendments
4. **Parliamentary Acts and Bills**

### For Historical Facts:
1. **NCERT Textbooks**: Classes 6-12 History
2. **Freedom Struggle by Bipan Chandra**
3. **India's Struggle for Independence by Bipan Chandra**
4. **Official Government Archives**

### For Case Laws:
1. **Supreme Court of India Website**: https://main.sci.gov.in
2. **SCC Online** (Subscription required)
3. **Indian Kanoon**: https://indiankanoon.org
4. **Manupatra** (Subscription required)

### For Economic Data:
1. **Economic Survey** (Annual)
2. **Budget Documents**
3. **RBI Annual Reports**
4. **NITI Aayog Reports**
5. **Ministry of Finance Press Releases**

### For Current Affairs:
1. **PIB (Press Information Bureau)**: https://pib.gov.in
2. **Rajya Sabha TV Discussions**
3. **The Hindu** editorials
4. **Indian Express** (verified articles only)
5. **PRS India**: https://prsindia.org

## Data Quality Standards

### Verification Checklist:
- [ ] Source is official government document or authoritative publication
- [ ] Facts cross-referenced with at least 2 independent sources
- [ ] Dates and numbers verified
- [ ] Citations include page numbers (for books) or URLs (for online sources)
- [ ] No AI-generated content without expert review
- [ ] All PYQs verified against official UPSC question papers

### Priority Order for Seeding:
1. **Week 1**: Constitutional Facts (200+ entries) - Most testable
2. **Week 1**: Landmark Cases (50+ cases) - Frequently asked
3. **Week 2**: Historical Facts (200+ events) - Core syllabus
4. **Week 2**: Authentic PYQs - Polity (100+ questions)
5. **Week 3**: Economic Data (100+ policies/statistics)
6. **Week 3**: Authentic PYQs - Economy (100+ questions)
7. **Week 4**: Current Affairs from PIB (last 6 months)
8. **Week 4**: Authentic PYQs - Other subjects (300+ questions)

## Important Notes

1. **Do NOT use AI to generate this data** - All data must come from verified sources
2. **Start with Polity and History** - These are the most factual subjects
3. **Quality over quantity** - 100 verified facts better than 1000 AI-generated ones
4. **Track sources meticulously** - Every entry must have proper citation
5. **Get expert review** - Have UPSC aspirants/coaches review seeded data

## Next Steps After Seeding

1. Run `verify-tutor-facts` function on existing tutor responses
2. Flag any responses that contradict seeded facts
3. Update tutor prompts to reference fact databases
4. Implement fact-checking in all tutor responses
5. Add disclaimers for AI-evaluated content

## Monitoring

Track these metrics after seeding:
- Number of verified PYQs: Target 500+
- Number of constitutional facts: Target 200+
- Number of case laws: Target 50+
- Number of historical facts: Target 200+
- Current affairs verification rate: Target 100%
- Fact verification API calls per day
- Tutor response accuracy rate (vs verified facts)

## Contact

For questions about data seeding or to contribute verified data, please ensure all contributions are properly cited and verified.