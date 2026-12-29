import { V14_MEDIA } from './v14Media';

export const V14_CONTACT_TOPICS = [
  'CBAM readiness',
  'ESG & BRSR Core',
  'Carbon accounting',
  'Carbon project PDD documentation',
  'ESG team training',
  'BRSR preparation for smaller teams',
] as const;

export const V14_NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Advisory', path: '/advisory' },
  { label: 'Academy', path: '/academy' },
  { label: 'Insights', path: '/insights' },
  { label: 'News', path: '/news' },
  { label: 'FAQs', path: '/faqs' },
] as const;

export const V14_ENGAGEMENT_STEPS = [
  {
    title: 'Define the scope',
    text: 'Agree on the decision, reporting boundary, timetable and expected outputs. One brief helps teams avoid duplicate requests.',
  },
  {
    title: 'Match the specialists',
    text: 'We align partner expertise with the assignment, from plant emissions to corporate disclosures. You know who handles each part.',
  },
  {
    title: 'Document the work',
    text: 'Consultants link figures to records and document assumptions, data gaps and methods in a consistent format.',
  },
  {
    title: 'Review and hand over',
    text: 'We review the work against the brief with your team, flag unresolved questions and explain how to update the file next time.',
  },
] as const;

export const V14_HOME_TILES = [
  {
    id: 'cbam',
    label: 'CBAM ↗',
    path: '/advisory/cbam',
    image: V14_MEDIA.topic0,
    alt: 'Export cartons in a distribution warehouse',
  },
  {
    id: 'brsr',
    label: 'BRSR ↗',
    path: '/advisory/brsr',
    image: V14_MEDIA.topic1,
    alt: 'Calculator and statements laid out for review',
  },
  {
    id: 'ghg',
    label: 'GHG accounting ↗',
    path: '/advisory/ghg-accounting',
    image: V14_MEDIA.topic6,
    alt: 'Electricity transmission towers at dusk',
  },
  {
    id: 'carbon',
    label: 'Carbon projects ↗',
    path: '/advisory/carbon-projects',
    image: V14_MEDIA.topic5,
    alt: 'Sunlight through a stand of forest trees',
  },
  {
    id: 'academy',
    label: 'Academy ↗',
    path: '/academy',
    image: V14_MEDIA.topic4,
    alt: 'Learner taking notes beside a laptop',
  },
] as const;

export interface V14NewsItem {
  date: string;
  title: string;
  summary: string;
  url: string;
  homeLinkLabel: string;
  newsLinkLabel: string;
}

export const V14_NEWS_ITEMS: V14NewsItem[] = [
  {
    date: '22 Dec 2026',
    title: 'CBAM portal closes on 4 January 2027',
    summary:
      'The Commission recommends saving quarterly reports by 3 January 2027. This is a download reminder, not a new filing deadline.',
    url: 'https://taxation-customs.ec.europa.eu/news/cbam-transitional-declarant-portal-closes-4-january-2027-2026-12-22_en',
    homeLinkLabel: 'Read the Commission notice ↗',
    newsLinkLabel: 'European Commission ↗',
  },
  {
    date: '18 Dec 2026',
    title: 'New emissions report template',
    summary:
      'The Commission published the operator template for the definitive CBAM period. Check the format before preparing your next data handover.',
    url: 'https://taxation-customs.ec.europa.eu/news/cbam-operators-emissions-report-template-now-available-2026-12-18_en',
    homeLinkLabel: 'Read the Commission notice ↗',
    newsLinkLabel: 'European Commission ↗',
  },
  {
    date: '18 Dec 2026',
    title: 'Carbon price deductions explained',
    summary:
      'A Commission explainer discusses how a carbon price paid outside the EU may affect CBAM obligations.',
    url: 'https://taxation-customs.ec.europa.eu/news/cbam-conversation-carbon-price-deduction-2026-12-18_en',
    homeLinkLabel: 'Read the Commission notice ↗',
    newsLinkLabel: 'European Commission ↗',
  },
  {
    date: '10 Dec 2026',
    title: 'Norway and Iceland join platform preparations',
    summary:
      'The countries signed a procurement agreement for the common platform ahead of the planned CBAM extension on 1 January 2027.',
    url: 'https://taxation-customs.ec.europa.eu/news/norway-and-iceland-sign-agreement-join-cbam-common-central-platform-procurement-arrangement-2026-12-10_en',
    homeLinkLabel: 'Read the Commission notice ↗',
    newsLinkLabel: 'European Commission ↗',
  },
];

export interface V14FaqItem {
  question: string;
  answer: string;
  sourceLabel?: string;
  sourceUrl?: string;
}

export const V14_FAQ_ITEMS: V14FaqItem[] = [
  {
    question: 'Who has CBAM obligations?',
    answer:
      'The definitive regime began on 1 January 2026. EU importers of covered goods face obligations including reporting embedded emissions. Check the goods, applicable exemptions and importer arrangements before deciding scope.',
    sourceLabel: 'European Commission · checked 23 Dec 2026 ↗',
    sourceUrl: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en',
  },
  {
    question: 'Is value chain reporting the same as BRSR Core assessment?',
    answer:
      'No. The voluntary value chain provision concerns partner disclosures. Check the separate assessment or assurance provisions for the listed entity itself.',
    sourceLabel: 'SEBI · checked 23 Dec 2026 ↗',
    sourceUrl: 'https://www.sebi.gov.in/sebi_data/attachdocs/jan-2026/1769776024792.pdf#page=27',
  },
  {
    question: 'Does a project document secure carbon credits?',
    answer:
      'No. Under Verra’s VCS programme, an approved body must validate the project description. Preparing the document alone does not establish approval.',
    sourceLabel: 'Verra · checked 23 Dec 2026 ↗',
    sourceUrl: 'https://verra.org/programs/verified-carbon-standard/project-description-and-monitoring-report/',
  },
  {
    question: 'Can I join the Academy today?',
    answer: 'The paid CBAM course is in development. You can explore our free guides now.',
  },
  {
    question: 'What should I bring to a consultation?',
    answer:
      'Start with the reporting request, the deadline and a list of records available. Keep sensitive information out of the first message.',
  },
  {
    question: 'What is the difference between Scope 1, Scope 2 and Scope 3 emissions?',
    answer:
      'Scope 1 covers direct emissions from owned or controlled sources such as boilers, furnaces and company vehicles. Scope 2 covers indirect emissions from purchased electricity, steam, heating or cooling. Scope 3 covers other indirect emissions across your value chain, including purchased goods, freight, waste and product use.',
    sourceLabel: 'GHG Protocol Corporate Standard ↗',
    sourceUrl: 'https://ghgprotocol.org/corporate-standard',
  },
  {
    question: 'Can we use default values for EU CBAM instead of actual plant emissions?',
    answer:
      'Under the definitive CBAM regime, actual installation-level emissions verified under the EU rules give buyers accurate product figures, whereas default values may carry conservative mark-ups. Check the current Commission implementing guidance for your specific CN product code and reporting period.',
    sourceLabel: 'European Commission · CBAM guidance ↗',
    sourceUrl: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en',
  },
  {
    question: 'Do Indian MSMEs and suppliers need ESG or BRSR data even if not listed?',
    answer:
      'Even when not directly mandated to file BRSR, suppliers and exporters increasingly receive ESG, emissions and workforce data requests from listed Indian customers, European importers and lenders. Preparing a clean core data pack once helps respond consistently across requests.',
  },
  {
    question: 'What is the difference between location-based and market-based Scope 2 accounting?',
    answer:
      'Location-based Scope 2 applies the average emission factor of the electricity grid where your site operates. Market-based Scope 2 reflects electricity sourced through specific contractual instruments such as PPAs, green tariffs or energy attribute certificates, provided they meet quality criteria.',
    sourceLabel: 'GHG Protocol Scope 2 Guidance ↗',
    sourceUrl: 'https://ghgprotocol.org/scope-2-guidance',
  },
  {
    question: 'How does Kai Prakriti handle confidential invoices and production records?',
    answer:
      'Keep confidential invoices, customer contracts and employee files out of your initial enquiry. Once scope is agreed, we establish clear confidentiality terms (including an NDA where required) and work only with the minimum evidence needed for the reporting boundary.',
  },
  {
    question: 'How are advisory engagements delivered?',
    answer:
      'Kai Prakriti coordinates your brief end to end. Depending on sector and scope, experienced partner consultants and domain specialists deliver the technical calculations, documentation review or training on our behalf.',
  },
  {
    question: 'How is a GHG inventory different from a product carbon footprint or LCA?',
    answer:
      'A corporate GHG inventory measures total emissions of an organisation over a reporting year (typically FY or CY). A product carbon footprint or life-cycle assessment (LCA) tracks emissions per unit of product across defined stages—such as cradle-to-gate—which is closer to what trade disclosures like CBAM ask for.',
  },
  {
    question: 'Who is the Academy CBAM course built for?',
    answer:
      'It is designed for export managers, sustainability analysts, finance and compliance teams, and consultants working with EU-bound industrial goods. No prior CBAM filing experience is required; register your interest on the Academy page for launch updates.',
  },
];

export interface V14StudyBlock {
  type: 'h2' | 'h3' | 'p' | 'example' | 'details';
  text?: string;
  heading?: string;
  paragraphs?: string[];
  summary?: string;
}

export interface V14AdvisoryService {
  index: number;
  num: string;
  slug: string;
  title: string;
  heroTitle: string;
  heroEmphasis?: string;
  summary: string;
  ledgerCitationLabel: string;
  ledgerCitationUrl: string;
  showKicker?: boolean;
  backLabel?: string;
  lead?: string;
  sections: { heading: string; text: string }[];
  faq: { summary: string; text: string };
  citationLabel: string;
  citationUrl: string;
  ctaLabel: string;
  relatedGuideLabel?: string;
  relatedGuidePath?: string;
  paper: {
    kicker: string;
    title: string;
    intro: string;
    steps: string[];
    outputHeading: string;
    outputText: string;
    image: string;
    imageAlt: string;
  };
  study?: {
    kicker: string;
    blocks: V14StudyBlock[];
    checklist: string[];
    sourcesNote: string;
    sources: { label: string; url: string }[];
  };
}

export const V14_ADVISORY_SERVICES: V14AdvisoryService[] = [
  {
    index: 0,
    num: '01',
    slug: 'cbam',
    title: 'CBAM readiness',
    heroTitle: 'CBAM readiness',
    summary:
      'Map goods and production inputs, identify missing emissions records and prepare a data file for your EU importer.',
    ledgerCitationLabel: 'European Commission · checked 23 Dec 2026 ↗',
    ledgerCitationUrl: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en',
    showKicker: true,
    backLabel: '← All advisory services',
    lead: 'Exporters and plant teams responding to EU buyers.',
    sections: [
      {
        heading: 'What to bring',
        text: 'A buyer request, product codes, output by plant, fuel use and production dates.',
      },
      {
        heading: 'What you receive',
        text: 'A product-to-plant map, a list of missing records and a working emissions file for discussion with the importer.',
      },
    ],
    faq: {
      summary: 'Can we start with just one product?',
      text: 'Yes. Pick one shipment and reconcile its production period and units before expanding the file.',
    },
    citationLabel: 'European Commission · checked 23 Dec 2026 ↗',
    citationUrl: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en',
    ctaLabel: 'Discuss this work ↗',
    relatedGuideLabel: 'Your EU buyer wants emissions data. Where do you start? ↗',
    relatedGuidePath: '/insights/cbam-buyer-request',
    paper: {
      kicker: 'ILLUSTRATIVE EXAMPLE',
      title: 'Responding to an importer',
      intro:
        'A buyer requests a single emissions figure for goods made at two plants. Averaging immediately can hide differences in production routes.',
      steps: [
        'Separate the order by product code, installation and production period.',
        'Match output units to fuel and electricity records for each plant.',
        'Ask the importer to confirm the required format and the treatment of missing values.',
      ],
      outputHeading: 'Example output',
      outputText:
        'A shipment register linking each line to a plant, period, input source and unresolved question.',
      image: V14_MEDIA.topic0,
      imageAlt: 'Export cartons in a distribution warehouse',
    },
    study: {
      kicker: 'LEARNING GUIDE · ALLOW 15–20 MINUTES WITH EXERCISES · 23 DEC 2026',
      blocks: [
        { type: 'h2', text: 'What is being measured at the border?' },
        {
          type: 'p',
          text: 'A customer in Europe buys a batch of steel parts. A week later, the purchasing manager asks how much carbon was released to make them. The parts arrived in ordinary boxes with no visible smoke. The question is about emissions that occurred long before delivery, when materials were processed and energy was used.',
        },
        {
          type: 'p',
          text: 'The European Union (EU) calls its system the Carbon Border Adjustment Mechanism (CBAM). It addresses carbon leakage, the risk that production shifts to places with less stringent carbon constraints or that imports replace domestic goods for that reason. The mechanism links covered imports to a carbon price. The manufacturing information needed to operate it often sits with producers outside Europe.',
        },
        {
          type: 'p',
          text: 'Embedded emissions are the emissions attributed to goods under the applicable rules. The word embedded does not mean that the finished item contains an equivalent mass of gas. Think of a loaf of bread. The energy used by an oven leaves no label on the loaf. A baker could still track the fuel, the number of loaves and the share attributable to each batch. The analogy explains attribution. Bread is not our example of a covered product.',
        },
        { type: 'h2', text: 'Who needs to do what?' },
        {
          type: 'p',
          text: 'Separate the customer’s reporting responsibilities from the supplier’s commercial request. For covered imports, the EU importer or a qualifying representative may have legal obligations as the declarant, the party responsible for the declaration. An installation operator holds information on how the goods were made. An exporter may be the operator, a distributor buying from several operators or a trading company.',
        },
        {
          type: 'p',
          text: 'Draw a line from the producer to the importer. Under each business, write what it can actually confirm. A trader might know the shipment weight and invoice number but have no access to kiln fuel data. A plant engineer may know the process yet have no idea which customs code the buyer declared. Treat that gap as a request for information. Guessing a value could create a precise-looking answer for the wrong goods.',
        },
        { type: 'h2', text: 'First decision: are these goods covered?' },
        {
          type: 'p',
          text: 'The Commission groups covered goods into cement, iron and steel, aluminium, fertilisers, electricity and hydrogen. A broad sector label is only a starting point. An item that contains metal does not automatically have the same treatment as a shipment of raw metal. Ask the importer to confirm the Combined Nomenclature (CN) code, the EU system used to classify goods. Compare it with the current legal annex and check origin, exemptions and any applicable thresholds.',
        },
        {
          type: 'p',
          text: 'For a mixed order, keep one row per product and production site. Record the code supplied by the responsible party, the source of the classification and whether it is confirmed. A company-level sales total cannot answer whether a particular line falls inside the rules. Where classification remains disputed, pause that line and ask the importer or its customs specialist to resolve it.',
        },
        { type: 'h2', text: 'Follow the physical process' },
        {
          type: 'p',
          text: 'Start with the production route. An installation is the facility where production takes place. Map the relevant steps, such as making an intermediate material and processing it into a finished product. An intermediate input whose embedded emissions are relevant to a later product is sometimes called a precursor. Which inputs count depends on the prescribed production route and rules.',
        },
        {
          type: 'p',
          text: 'In cement production, heating limestone can release carbon dioxide through a chemical reaction. Burning fuel to heat the kiln releases more. Both can occur at the installation. Electricity used to run equipment can involve emissions elsewhere at a power station. These examples distinguish direct emissions from indirect emissions. Check the applicable treatment for the actual goods before adding any category.',
        },
        {
          type: 'p',
          text: 'A useful sketch has three columns. On the left, list incoming materials and energy. In the middle, show equipment and processes. On the right, list outputs by product. Circle meters serving more than one line. Those circles identify places where an allocation decision may be needed. Allocation means sharing a measured total between activities. The legal method must govern that decision.',
        },
        {
          type: 'example',
          heading: 'A numerical illustration',
          paragraphs: [
            'Suppose a single production route made 600 tonnes of one product. Assume, only for this exercise, that 900 tonnes of carbon dioxide equivalent were already correctly attributed to that output. Carbon dioxide equivalent is a common unit for comparing the warming effect of greenhouse gases.',
            'Divide 900 by 600. The intensity is 1.5 tonnes of carbon dioxide equivalent per tonne of product. A 40-tonne order at that intensity corresponds to 60 tonnes of carbon dioxide equivalent. The result describes a quantity of emissions. It says nothing on its own about an importer’s payment.',
            'Now suppose the order actually contains 25 tonnes from that plant and 15 from a second site with an illustrative intensity of 2.1. The first portion contributes 37.5 tonnes and the second 31.5. Together they give 69 tonnes. Using only the first site would miss nine tonnes. This is a demonstration of weighted arithmetic, not an approved CBAM calculation or a substitute for installation-level reporting.',
          ],
        },
        { type: 'h2', text: 'Why two spreadsheets can disagree' },
        {
          type: 'p',
          text: 'A sales spreadsheet records shipments. A production spreadsheet records output. Goods can be made in one period, stored and sold later. If the factory made 600 tonnes and shipped only 450, dividing all manufacturing emissions by shipments would produce 2.0 instead of 1.5. Investigate inventory movements before assuming one department made an error.',
        },
        {
          type: 'p',
          text: 'Another discrepancy arises when the producer reports kilograms and the buyer imports tonnes into a template. One tonne equals 1,000 kilograms. A raw quantity of 40,000 becomes 40 tonnes. Keep the original field, its unit and a separate conversion field. If a result differs by a factor of 1,000, check units before debating the production technology.',
        },
        { type: 'h2', text: 'Use the right version of the rules' },
        {
          type: 'p',
          text: 'The transitional reporting period ended in 2025. The definitive regime began on 1 January 2026. A training exercise from the transition can help explain the chemistry of cement or how a plant organises records. Its reporting timetable and old spreadsheet fields should not be carried forward without checking current legislation.',
        },
        {
          type: 'p',
          text: 'The Commission published an operator emissions report template on 18 December 2026. Begin with the current instructions and check whether a newer version is available. Record the version used. Distinguish measured plant information from values supplied by legislation. A missing measurement is not permission to invent an average. If an actual value is proposed, confirm what supporting evidence and independent verification the current rules require.',
        },
        { type: 'h2', text: 'Build a response the buyer can use' },
        {
          type: 'p',
          text: 'Send a short cover note with the data file. Identify the goods, site, period, quantity unit and method reference. List unresolved fields separately. If a precursor figure is pending, say which supplier is expected to provide it and when you will follow up. Protect confidential production data by agreeing the transfer channel and recipients first.',
        },
        {
          type: 'p',
          text: 'A useful internal handover gives the next colleague a starting point. Keep a product register with the shipment reference, plant, production route, source documents, original quantities, converted quantities and reviewer. Save each release with a date. If a source changes, identify which deliveries may be affected before sending a revision.',
        },
        { type: 'h2', text: 'Try it yourself — a split order' },
        {
          type: 'p',
          text: 'A shipment contains 12 tonnes at an illustrative intensity of 1.2 and eight tonnes at 1.8. Find the emissions and weighted intensity. What information would you still need before using these numbers?',
        },
        {
          type: 'details',
          summary: 'Reveal the reasoning',
          text: 'The two amounts are 14.4 and 14.4, giving 28.8 tonnes of carbon dioxide equivalent. Divide by 20 tonnes to get 1.44 per tonne. A simple average would give 1.5 and ignore the unequal quantities. Confirm the sites, production periods, methods, legal product mapping and units before using any real result.',
        },
        { type: 'h2', text: 'Practice workshop' },
        { type: 'h3', text: 'A shipment file is incomplete' },
        {
          type: 'p',
          text: 'Draw a table on paper with one row per order line. Use columns for site, product, period, mass, data status and owner. A trader has three deliveries of the same product. The first is 30 tonnes from plant A, the second 20 from B, the third 10 from an unknown site. A has supplied an intensity of 1.4 tonnes of carbon dioxide equivalent per tonne. B has sent its company inventory only.',
        },
        {
          type: 'p',
          text: 'Which lines can support a provisional calculation? Calculate the share by mass with a known site and the share with usable intensity data. Draft the first two questions you would send.',
        },
        {
          type: 'details',
          summary: 'Compare your first answer',
          text: 'Fifty of 60 tonnes have a known site, about 83%. Only 30 tonnes, or 50%, have a product intensity for this exercise. Those 30 give 42 tonnes of carbon dioxide equivalent, subject to checking the method. Do not spread B’s corporate total across its products without the necessary production data. Ask B for the installation-specific record and ask the trader to trace the final delivery.',
        },
        {
          type: 'p',
          text: 'The buyer sends a revised quantity of 32 tonnes for A. Identify the source that should change, calculate the revised provisional amount and write a one-sentence revision note.',
        },
        {
          type: 'details',
          summary: 'Review the second decision',
          text: 'At the same assumed rate the provisional amount is 44.8 tonnes. Update both the dispatch reconciliation and the total shipment mass. Explain that the revised weight affects plant A only and that two lines remain unresolved.',
        },
      ],
      checklist: [
        'Confirm the importer, goods code and reporting purpose.',
        'Trace quantities to the installations that produced them.',
        'Check boundaries, precursor treatment, dates and measurement units.',
        'Identify the current method and record evidence for every input.',
        'Flag unknowns and agree who will resolve them before release.',
      ],
      sourcesNote:
        'Checked 23 December 2026. Examples and practice figures are fictional. For a live decision, confirm which current rules and methods apply to your circumstances.',
      sources: [
        {
          label: 'European Commission · CBAM legislation and guidance ↗',
          url: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-legislation-and-guidance_en',
        },
        {
          label: 'European Commission · Sector guidance ↗',
          url: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-sectors_en',
        },
        {
          label: 'European Commission · Operator template, 18 December 2026 ↗',
          url: 'https://taxation-customs.ec.europa.eu/news/cbam-operators-emissions-report-template-now-available-2026-12-18_en',
        },
      ],
    },
  },
  {
    index: 1,
    num: '02',
    slug: 'brsr',
    title: 'ESG & BRSR Core',
    heroTitle: 'ESG & BRSR Core',
    summary:
      'Assign each indicator to a data owner and organise source records for your BRSR disclosures.',
    ledgerCitationLabel: 'SEBI · checked 23 Dec 2026 ↗',
    ledgerCitationUrl:
      'https://www.sebi.gov.in/sebi_data/attachdocs/jan-2026/1769776024792.pdf#page=27',
    showKicker: true,
    backLabel: '← All advisory services',
    lead: 'Reporting leads coordinating finance, HR and operations.',
    sections: [
      {
        heading: 'What to bring',
        text: 'Your reporting template, previous disclosures and the names of indicator owners.',
      },
      {
        heading: 'What you receive',
        text: 'An indicator register, source-document index and a review checklist for BRSR Core.',
      },
    ],
    faq: {
      summary: 'What if two teams report different totals?',
      text: 'We reconcile the reporting period and boundaries first, then log exceptions for the responsible team.',
    },
    citationLabel: 'SEBI · checked 23 Dec 2026 ↗',
    citationUrl: 'https://www.sebi.gov.in/sebi_data/attachdocs/jan-2026/1769776024792.pdf#page=27',
    ctaLabel: 'Discuss this work ↗',
    relatedGuideLabel: 'Can a colleague reproduce your BRSR figure? ↗',
    relatedGuidePath: '/insights/brsr-evidence',
    paper: {
      kicker: 'ILLUSTRATIVE EXAMPLE',
      title: 'Resolving inconsistent disclosures',
      intro:
        'Finance reports annual electricity purchases. Operations reports meter readings. The figures differ because one site joined midyear.',
      steps: [
        'Confirm which locations and months belong in the disclosure.',
        'Reconcile bills with meter dates and isolate adjustments.',
        'Keep both source totals and record why the reported value differs.',
      ],
      outputHeading: 'Example output',
      outputText:
        'An indicator file containing a named owner, source references, adjustments and sign-off date.',
      image: V14_MEDIA.topic1,
      imageAlt: 'Calculator and statements laid out for review',
    },
    study: {
      kicker: 'LEARNING GUIDE · ALLOW 15–20 MINUTES WITH EXERCISES · 23 DEC 2026',
      blocks: [
        { type: 'h2', text: 'What is a Business Responsibility and Sustainability Report?' },
        {
          type: 'p',
          text: 'You are asked to prepare a figure for the annual report. A colleague sends you a spreadsheet titled “water”. Another sends an invoice. Both show different numbers. Before choosing either, you need to know what the question asks and which part of the company it covers.',
        },
        {
          type: 'p',
          text: 'In India, the Securities and Exchange Board of India (SEBI) sets disclosure requirements for listed entities. Business Responsibility and Sustainability Reporting (BRSR) gives companies a structured way to explain responsible business practices, management systems and performance. The report brings together information that would otherwise sit in departments such as finance, human resources, operations and procurement.',
        },
        {
          type: 'p',
          text: 'A smaller supplier might receive a customer questionnaire containing similar questions. Keep the distinction clear. A customer asking for information about its supply chain is different from a legal obligation to file your own listed-company report. Ask who will publish the information, what reporting year is involved and which instructions the requesting party is using.',
        },
        { type: 'h2', text: 'Read the form before collecting data' },
        {
          type: 'p',
          text: 'The reporting format has three broad parts. Section A contains general disclosures. It describes the entity, its activities, locations and people. A change here can affect figures throughout the rest of the report. If a new location appears, ask which performance indicators include it and from what date.',
        },
        {
          type: 'p',
          text: 'Section B covers management and process disclosures. It asks how the organisation translates its commitments into policies and oversight. A useful internal file distinguishes the existence of a policy from how it is implemented. Save the current version, approval date, scope and responsible team.',
        },
        {
          type: 'p',
          text: 'Section C concerns performance against responsible business principles. It covers topics such as employee wellbeing, environmental protection and consumer responsibility. Read the exact question and its supporting notes. A count at year end, an annual average and the total number of people employed at any point in the year can all be different.',
        },
        { type: 'h2', text: 'Where does BRSR Core fit?' },
        {
          type: 'p',
          text: 'BRSR Core is a subset of indicators within the wider report. It is not another name for the entire report. The applicable SEBI documents set out particular data definitions and requirements for these indicators. For each reporting period, check the relevant circular, current annexures and any updates. Confirm the entity’s position with the reporting or company secretarial team.',
        },
        {
          type: 'p',
          text: 'Keep the company’s own Core requirements separate from its value-chain disclosures. Value chain means businesses connected through purchases and sales, including suppliers and customers. A statement that a particular value-chain disclosure is voluntary cannot be extended automatically to the company’s own reporting duties. Keep a short record of the requirement, source paragraph, effective period and person who confirmed applicability.',
        },
        { type: 'h2', text: 'Turn one question into a data request' },
        {
          type: 'p',
          text: 'Imagine a question about electricity use. Instead of emailing ten sites to ask for “energy data”, give them a table with one row per meter and month. Include the site identifier, month of consumption, original unit, invoice reference, whether the reading was estimated and any corrections. Ask each owner to explain periods in which the meter was replaced or unavailable.',
        },
        {
          type: 'p',
          text: 'Identify the boundary. A standalone report generally concerns the reporting entity itself, while a consolidated view can include other entities in the group. Consult the current format and approved reporting boundary. A subsidiary’s utility invoice may be relevant to one view and outside another. Avoid quietly combining different boundaries when you compute a ratio.',
        },
        {
          type: 'p',
          text: 'Choose a consistent unit. Electricity bills may show kilowatt-hours, while a central register may show megawatt-hours. A megawatt-hour equals 1,000 kilowatt-hours. Keep the original quantity and the conversion side by side. Follow the reporting format for the final unit and conversions.',
        },
        {
          type: 'example',
          heading: 'Worked example — electricity reconciliation',
          paragraphs: [
            'Plant A reports 240,000 kilowatt-hours. Plant B reports 85 megawatt-hours. Converting the second figure gives 85,000 kilowatt-hours. The combined amount is 325,000 kilowatt-hours. Summing the two original cells as 240,085 would hide most of Plant B’s consumption.',
            'Finance reports 331,000 kilowatt-hours. The difference is 6,000. A closer look reveals that a replacement invoice for 6,000 units and the invoice it cancelled were both counted. After documenting the cancellation and checking the meter register, the team can reconcile to 325,000. If the cause were still unknown, the discrepancy would stay open.',
            'Keep the original invoices, the reversal and the corrected total together. A reviewer should be able to see why a number changed. This illustration shows reconciliation only. It does not calculate the complete energy disclosure, which may require other energy sources and prescribed units.',
          ],
        },
        { type: 'h2', text: 'A people indicator needs the same care' },
        {
          type: 'p',
          text: 'Suppose the company tracks how many people completed a safety briefing. An attendance sheet holds 130 signatures. Some people attended twice. Several visitors joined the session. Counting signatures would answer a question about attendance events. It would not establish how many eligible workers completed the briefing.',
        },
        {
          type: 'p',
          text: 'Ask the personnel team to reconcile eligible individuals using restricted identifiers. Keep employees, workers and other categories distinct as required by the chosen definition. Use aggregate counts in the working file circulated to the wider reporting group. A figure should not expose names, health information or grievance details.',
        },
        { type: 'h2', text: 'Review the narrative alongside the numbers' },
        {
          type: 'p',
          text: 'A report might say that all locations have introduced a new waste process, while one location’s data shows the old arrangement. Ask whether the policy was approved centrally but implementation is still under way. Describe the actual coverage and date. The distinction between an intention and an operational change matters to readers.',
        },
        {
          type: 'p',
          text: 'Compare the current year with the previous one. Look for discontinuities around acquisitions, disposals, changes in calculation methods or corrected data. Write a short explanation of material differences. Keep an internal log of whether the comparison uses the original or revised prior-year figure and why.',
        },
        { type: 'h2', text: 'Run a rehearsal before publication' },
        {
          type: 'p',
          text: 'Pick a mix of environmental, social and governance indicators. Give the reviewer only the approved reporting file and the source index. Ask which inputs are estimates, whether the figures can be recreated and who authorised adjustments. A question that takes hours to answer during rehearsal identifies a weakness in the handover.',
        },
        {
          type: 'p',
          text: 'After review, lock the agreed release internally and note the version sent to the reporting team. If a late correction arrives, trace which tables and narrative statements use that number. Updating one workbook cell is only the first part of the correction.',
        },
        { type: 'h2', text: 'Try it yourself — count people or events?' },
        {
          type: 'p',
          text: 'An attendance sheet has 110 signatures. Ten are repeat entries by eligible workers and five are one-time visitors. Assume the groups do not overlap. The eligible group has 100 workers. How many unique eligible workers attended, and which records would you request?',
        },
        {
          type: 'details',
          summary: 'Reveal the reasoning',
          text: 'Subtract ten repeats and five visitors to obtain 95 unique eligible attendees. Coverage is 95% for this defined group. Confirm the worker list, date range, duplicate handling and whether attendance actually meets the completion definition. This teaching example is not a prescribed BRSR indicator.',
        },
        { type: 'h2', text: 'Practice workshop' },
        { type: 'h3', text: 'Build an evidence index' },
        {
          type: 'p',
          text: 'Two sites submit their annual water records. Site A reports 12,000 cubic metres measured by a main meter. Site B reports 2,500,000 litres from tanker invoices. The head office register shows 15,000 cubic metres for both sites.',
        },
        {
          type: 'p',
          text: 'Convert to one unit, calculate the difference and list three checks. Decide which figures should be marked pending.',
        },
        {
          type: 'details',
          summary: 'Compare your first answer',
          text: 'Site B reports 2,500 cubic metres, producing a combined 14,500. The register is 500 higher. Check the cut-off, sources included and missing invoices. Confirm whether the meter already covers any tanker supply. Mark the combined result unresolved rather than silently assigning 500 to a site.',
        },
        {
          type: 'p',
          text: 'Suppose a previously missing 500-cubic-metre delivery is found. Would that settle the question by itself?',
        },
        {
          type: 'details',
          summary: 'Review the second decision',
          text: 'Check the date, receiving site and original document number. Confirm that the same delivery did not appear in another register and that it belongs within the reporting definition. If those checks succeed, reconcile to 15,000 and keep the correction history.',
        },
      ],
      checklist: [
        'Identify the entity, report year and current SEBI instructions.',
        'Record each indicator’s definition, population, boundary and unit.',
        'Reconcile original records to calculated totals and investigate duplicates.',
        'Review changes in scope and check narrative claims against evidence.',
        'Record approvals, open issues and the version used for publication.',
      ],
      sourcesNote:
        'Checked 23 December 2026. Examples and practice figures are fictional. For a live decision, confirm which current rules and methods apply to your circumstances.',
      sources: [
        {
          label: 'Securities and Exchange Board of India · Master circular and reporting formats ↗',
          url: 'https://www.sebi.gov.in/sebi_data/attachdocs/jan-2026/1769776024792.pdf',
        },
        {
          label: 'SEBI · Frequently asked questions ↗',
          url: 'https://www.sebi.gov.in/sebi_data/faqfiles/apr-2025/1745399101865.pdf#page=18',
        },
      ],
    },
  },
  {
    index: 2,
    num: '03',
    slug: 'ghg-accounting',
    title: 'Carbon accounting',
    heroTitle: 'Carbon accounting',
    summary:
      'Define your organisational boundary and build a greenhouse gas inventory from activity records.',
    ledgerCitationLabel: 'GHG Protocol · checked 23 Dec 2026 ↗',
    ledgerCitationUrl: 'https://ghgprotocol.org/corporate-standard',
    showKicker: true,
    backLabel: '← All advisory services',
    lead: 'Businesses preparing a first greenhouse gas inventory or revising a prior one.',
    sections: [
      {
        heading: 'What to bring',
        text: 'Site lists, energy bills, fuel records, purchasing data and the period covered.',
      },
      {
        heading: 'What you receive',
        text: 'A boundary note, an activity ledger and a calculation workbook linking factors, units and assumptions.',
      },
    ],
    faq: {
      summary: 'Are supplier figures automatically included?',
      text: 'We first check what each figure covers so freight or materials are not counted twice.',
    },
    citationLabel: 'GHG Protocol · checked 23 Dec 2026 ↗',
    citationUrl: 'https://ghgprotocol.org/corporate-standard',
    ctaLabel: 'Discuss this work ↗',
    relatedGuideLabel: 'Where do purchased goods end and freight emissions begin? ↗',
    relatedGuidePath: '/insights/scope-3-purchases-freight',
    paper: {
      kicker: 'ILLUSTRATIVE EXAMPLE',
      title: 'Separating activity from emissions',
      intro:
        'A team compares two years of purchased electricity. Consumption fell, but the emissions factor also changed.',
      steps: [
        'Record consumption in a common unit before applying factors.',
        'Keep the geography, year, unit and source of each factor.',
        'Recalculate using a consistent comparison basis to explain the drivers internally.',
      ],
      outputHeading: 'Example output',
      outputText:
        'A calculation trail that distinguishes changes in consumption from changes in assumptions.',
      image: V14_MEDIA.topic6,
      imageAlt: 'Electricity transmission towers at dusk',
    },
    study: {
      kicker: 'LEARNING GUIDE · ALLOW 15–20 MINUTES WITH EXERCISES · 23 DEC 2026',
      blocks: [
        { type: 'h2', text: 'How can a business count an invisible gas?' },
        {
          type: 'p',
          text: 'A delivery van burns fuel. A warehouse buys electricity. A factory purchases steel. Each activity can contribute to climate change, but the fuel bill, electricity meter and steel invoice use different units. Greenhouse gas (GHG) accounting turns information about those activities into an organised estimate of emissions.',
        },
        {
          type: 'p',
          text: 'Greenhouse gases absorb and re-emit heat in the atmosphere. Carbon dioxide, methane and nitrous oxide are examples. The same mass of different gases can have different warming effects. Carbon dioxide equivalent, written CO₂e, expresses those effects using a common reference. The conversion depends on the global warming potential used and its time horizon. Document the basis required by the relevant standard.',
        },
        {
          type: 'p',
          text: 'An inventory is the list of emission sources and amounts for a defined organisation and period. A well-prepared inventory can help a manager see where emissions arise and where better data would improve decisions. A total with no boundary or year is difficult to interpret.',
        },
        { type: 'h2', text: 'Draw the boundary before calculating' },
        {
          type: 'p',
          text: 'Start with the business structure. List offices, plants, warehouses, vehicles and joint operations. The Greenhouse Gas Protocol Corporate Standard describes approaches based on equity share or control. Equity share considers the organisation’s economic interest. A control approach considers financial or operational control. Document which approach you use and apply it consistently.',
        },
        {
          type: 'p',
          text: 'Then draw a process map. What enters the organisation? What is burned, purchased, released, transported or sold? Include less visible sources such as refrigerant losses. Mark whether the source belongs to an operation inside the boundary or an outside business. A contractor working on your site does not automatically have the same classification as equipment your organisation controls.',
        },
        { type: 'h2', text: 'Understand the three scopes' },
        {
          type: 'p',
          text: 'Scope 1 covers direct emissions from sources the organisation owns or controls within its chosen boundary. Examples include fuel burned in a controlled boiler and leaks of refrigerant from equipment. A fuel invoice is a useful starting point, but fuel purchased during a year may differ from fuel consumed because storage levels changed.',
        },
        {
          type: 'p',
          text: 'Scope 2 accounts for emissions associated with generation of purchased or acquired electricity, steam, heat and cooling consumed by the organisation. The power station may be far away. The company still records the relevant purchased energy in its own inventory. Consult Scope 2 guidance on location-based and market-based methods and the evidence required for contractual instruments.',
        },
        {
          type: 'p',
          text: 'Scope 3 concerns other indirect emissions along the value chain. It includes categories such as purchased goods and services, upstream transport, employee commuting and use of sold products. A supplier’s direct emissions can appear in a customer’s indirect inventory. That is why the inventories of several companies cannot simply be added to estimate emissions across an economy.',
        },
        { type: 'h2', text: 'Activity data and emission factors' },
        {
          type: 'p',
          text: 'Activity data describes how much of something happened. Examples are litres of diesel consumed, kilowatt-hours of electricity used and tonnes of material purchased. An emission factor estimates emissions per unit of that activity. Check the numerator and denominator. Kilograms of carbon dioxide per litre and kilograms of carbon dioxide equivalent per tonne are not interchangeable.',
        },
        {
          type: 'p',
          text: 'Choose a factor appropriate to the activity, geography, period, gas coverage and reporting method. Preserve its publication, version and any conversion applied. Some factors already express a combined greenhouse gas result. Applying a second warming conversion to those values would distort the answer.',
        },
        {
          type: 'example',
          heading: 'Worked example — a small workshop',
          paragraphs: [
            'For arithmetic practice only, suppose a workshop uses 2,000 litres of fuel and 12,000 kilowatt-hours of purchased electricity. Use invented factors of 2.5 kilograms CO₂e per litre and 0.5 kilograms CO₂e per kilowatt-hour. These are teaching values, not factors for a real inventory.',
            'Fuel gives 2,000 × 2.5 = 5,000 kilograms CO₂e. Divide by 1,000 to express the answer as five tonnes. Electricity gives 12,000 × 0.5 = 6,000 kilograms, or six tonnes. Assuming the fuel was burned on site in a controlled boiler, these are illustrative Scope 1 and Scope 2 amounts respectively.',
            'Their subtotal is 11 tonnes. Call it a subtotal for the two sources. It excludes any other equipment, refrigerant losses and value-chain sources. If the workshop made 1,100 comparable units, the subtotal per unit is 11,000 kilograms divided by 1,100, or ten kilograms CO₂e.',
          ],
        },
        { type: 'h2', text: 'Check purchases against actual consumption' },
        {
          type: 'p',
          text: 'A fuel tank contains 300 litres at the start of a month. Deliveries add 1,200 litres. At the end of the month 450 litres remain. Assuming there are no other movements or losses, consumption equals opening stock plus additions minus closing stock. The result is 1,050 litres. Using deliveries alone would overstate consumption by 150 litres.',
        },
        {
          type: 'p',
          text: 'In practice, ask about transfers, returns, leaks and measurement uncertainty. If a stock reading is missing, flag it. An estimate should explain the source, assumption, period affected and how the team intends to replace it. Avoid filling gaps with zero merely because the spreadsheet needs a number.',
        },
        { type: 'h2', text: 'Explain a change between years' },
        {
          type: 'p',
          text: 'Suppose electricity use falls by 5% while the emissions factor rises. Electricity-related emissions might still increase. To explain the result, calculate a comparison using the old factor with the new activity. The difference between that amount and the old total helps isolate the activity change. Then compare it with the new result using the updated factor.',
        },
        {
          type: 'p',
          text: 'Label the comparison as internal analysis. Use the correct factor for each reported result. Also check for changes in organisational boundaries, outsourced operations and calculation methodology. A reduction caused by removing a facility from the inventory does not establish that its equipment became more efficient.',
        },
        { type: 'h2', text: 'Build a worksheet somebody else can follow' },
        {
          type: 'p',
          text: 'Give each row a site, source, period, original amount, original unit, conversion, factor, factor source and result. Add a field for scope and, for Scope 3, the category. Keep source records separate from formulas. Compare site totals with finance records, look for missing months and inspect any unexpectedly large changes.',
        },
        {
          type: 'p',
          text: 'Try a dimensional check. Write the units next to each number. Litres multiplied by kilograms per litre leave kilograms. If the units do not cancel, stop and review the inputs. This simple method catches errors that can survive a complicated spreadsheet.',
        },
        { type: 'h2', text: 'Try it yourself — what caused the fall?' },
        {
          type: 'p',
          text: 'A building used 10,000 kilowatt-hours last year and 9,000 this year. The imaginary factors were 0.6 and 0.5 kilograms CO₂e per kilowatt-hour. How much did emissions change, and how much of that change would appear if you kept the original factor?',
        },
        {
          type: 'details',
          summary: 'Reveal the reasoning',
          text: 'The original result was 6,000 kilograms. The new result is 4,500 kilograms, a reduction of 1,500. With the old factor the new activity gives 5,400 kilograms. In that comparison 600 kilograms of the change come from lower use and the remaining 900 from the changed factor.',
        },
        { type: 'h2', text: 'Practice workshop' },
        { type: 'h3', text: 'Prepare a source register' },
        {
          type: 'p',
          text: 'An organisation owns a van, buys office electricity and hires an independent carrier. The van consumed 600 litres of fuel. The office used 2,000 kilowatt-hours. The carrier moved 15 tonnes over 100 kilometres. Assume the van is controlled by the company and the carrier is outside the boundary.',
        },
        {
          type: 'p',
          text: 'Classify the sources. Use fictional factors of 2 kilograms per litre and 0.4 kilograms per kilowatt-hour for the first two. Leave the carrier factor blank.',
        },
        {
          type: 'details',
          summary: 'Compare your first answer',
          text: 'The controlled van contributes 1,200 kilograms of carbon dioxide equivalent to Scope 1. The electricity contributes 800 to Scope 2. Their subtotal is two tonnes. The carrier activity is 1,500 tonne-kilometres, an indirect value-chain source here. Without an appropriate factor or supplier emissions record its emissions remain unknown.',
        },
        {
          type: 'p',
          text: 'Someone enters the carrier activity directly into the emissions total. How could you prevent this and still retain the activity record?',
        },
        {
          type: 'details',
          summary: 'Review the second decision',
          text: 'Use separate columns for activity, activity unit, factor, factor unit, result and status. Reject a calculated result when the units do not cancel. Keep the freight row visible as pending and explicitly describe the subtotal as covering only the van and office electricity.',
        },
      ],
      checklist: [
        'Document the consolidation approach, sites and year.',
        'Map sources to scopes and record exclusions.',
        'Reconcile activity quantities, stocks and units.',
        'Keep factor references and distinguish actual data from estimates.',
        'Recalculate a sample and explain changes before publishing.',
      ],
      sourcesNote:
        'Checked 23 December 2026. Examples and practice figures are fictional. For a live decision, confirm which current rules and methods apply to your circumstances.',
      sources: [
        { label: 'GHG Protocol · Corporate Standard ↗', url: 'https://ghgprotocol.org/corporate-standard' },
        { label: 'GHG Protocol · Scope 2 guidance ↗', url: 'https://ghgprotocol.org/scope-2-guidance' },
        {
          label: 'GHG Protocol · Scope 3 calculation guidance ↗',
          url: 'https://ghgprotocol.org/scope-3-calculation-guidance-2',
        },
      ],
    },
  },
  {
    index: 3,
    num: '04',
    slug: 'carbon-projects',
    title: 'Carbon project PDD documentation',
    heroTitle: 'Carbon project',
    heroEmphasis: 'documentation.',
    summary:
      'Draft a project description covering baseline, additionality and monitoring. Eligibility and credit issuance remain uncertain.',
    ledgerCitationLabel: 'Verra · checked 23 Dec 2026 ↗',
    ledgerCitationUrl:
      'https://verra.org/programs/verified-carbon-standard/project-description-and-monitoring-report/',
    showKicker: true,
    backLabel: '← Advisory',
    sections: [
      {
        heading: 'Describe the project',
        text: 'Start with the site, technology, ownership and proposed activity. Document what would happen without the project and which records support that baseline.',
      },
      {
        heading: 'Plan for monitoring',
        text: 'Identify the measurements, collection frequency and data owners for the selected methodology. We help draft the project design document. Credit eligibility and issuance are not guaranteed.',
      },
    ],
    faq: {
      summary: 'Who is this for?',
      text: 'Project developers assessing a potential carbon activity. Bring site records, the proposed start date and historic activity data. We prepare a baseline narrative and monitoring table.',
    },
    citationLabel: 'Verra · checked 23 Dec 2026 ↗',
    citationUrl:
      'https://verra.org/programs/verified-carbon-standard/project-description-and-monitoring-report/',
    ctaLabel: 'Discuss a project ↗',
    paper: {
      kicker: 'ILLUSTRATIVE EXAMPLE',
      title: 'Testing the baseline',
      intro:
        'A facility is considering replacing a fossil-fuel boiler. A credible comparison starts with the heat supplied, not just the fuel purchased.',
      steps: [
        'Collect historical fuel, output and operating-hour records.',
        'Document what would likely happen without the proposed investment.',
        'Identify which meters can capture useful heat and how missing readings will be handled.',
      ],
      outputHeading: 'Example output',
      outputText:
        'A baseline note, a monitoring register and a list of methodology questions to resolve before drafting.',
      image: V14_MEDIA.topic5,
      imageAlt: 'Sunlight through a stand of forest trees',
    },
    study: {
      kicker: 'LEARNING GUIDE · ALLOW 15–20 MINUTES WITH EXERCISES · 23 DEC 2026',
      blocks: [
        { type: 'h2', text: 'What makes a carbon project different from a company inventory?' },
        {
          type: 'p',
          text: 'A food processor proposes a new boiler. The engineering team expects lower fuel use. The finance team wants to know whether the savings could support a carbon project. Both teams need evidence, but they are asking different questions.',
        },
        {
          type: 'p',
          text: 'A company inventory estimates emissions within a defined boundary during a period. A carbon project asks how an activity changes emissions or removals compared with what would otherwise have happened. The alternative path is called the baseline scenario. You can measure fuel burned today. You cannot observe a parallel world in which the investment never occurred. That is why the baseline needs an argument supported by evidence.',
        },
        {
          type: 'p',
          text: 'A Project Design Document (PDD) describes the activity, the reasoning behind the comparison, the proposed calculations and how performance will be monitored. Programmes use different names and templates. Verra’s Verified Carbon Standard (VCS) programme, for example, refers to a project description. Use the programme’s current documents rather than assuming one template works everywhere.',
        },
        { type: 'h2', text: 'Start with the service being provided' },
        {
          type: 'p',
          text: 'A boiler supplies useful heat. A forest project might seek to increase carbon stored in vegetation. A waste project might capture gas that would otherwise escape. For each case, identify what physically changes, where it happens and how you will tell whether it happened.',
        },
        {
          type: 'p',
          text: 'For the boiler, comparing fuel purchases alone can mislead. A plant running fewer shifts will often burn less fuel even with unchanged equipment. Compare the heat delivered or an appropriate measure of production. Consider changes in pressure, temperature, moisture content and product mix where relevant. An engineer should help determine whether the units describe equivalent service.',
        },
        {
          type: 'p',
          text: 'For a land project, a count of seedlings planted does not establish the amount of carbon stored years later. Boundaries, survival, growth, previous land use and disturbances matter. Different types of projects need different evidence. Avoid borrowing a calculation because another project’s equipment looks similar.',
        },
        { type: 'h2', text: 'Find the applicable methodology early' },
        {
          type: 'p',
          text: 'A methodology gives rules for eligible activities, boundaries, baseline determination, calculations and monitoring. Start by checking the programme, document version, effective dates and conditions. Create a table with a row for each condition, the evidence available and the person responsible for unresolved items.',
        },
        {
          type: 'p',
          text: 'A proposed activity might fit the title of a methodology but fail a condition about technology, geography or timing. Check the rules before committing to a detailed forecast. Gather dated documents about investment planning, contracting and operation. Ask the programme specialist to review whether the relevant milestone dates affect eligibility. Do not reconstruct a decision history after the event.',
        },
        { type: 'h2', text: 'Baseline and additionality' },
        {
          type: 'p',
          text: 'A baseline describes the plausible alternative without the project. It might involve continuing existing equipment, replacing it with another available technology or following a requirement that already applies. The correct choice depends on the methodology and circumstances. A historical average is evidence about the past. It does not automatically predict the future.',
        },
        {
          type: 'p',
          text: 'Additionality asks whether the claimed outcome goes beyond what would have occurred without the project under the applicable programme’s tests. Consider whether a measure is mandatory, already standard practice or financially attractive without carbon-related incentives. Programme rules determine what must be demonstrated. Keep records that support and challenge the proposed explanation.',
        },
        {
          type: 'p',
          text: 'Consider a boiler scheduled for mandatory replacement. If the existing equipment could not legally continue operating, a baseline that assumes it operates indefinitely deserves scrutiny. Compare realistic alternatives. Document why one scenario was selected and what would change the conclusion.',
        },
        {
          type: 'example',
          heading: 'Worked example — comparing like with like',
          paragraphs: [
            'Imagine a facility supplying 1,000 units of useful heat. Assume a hypothetical baseline of 0.30 tonnes of carbon dioxide equivalent per unit and a project rate of 0.22. Carbon dioxide equivalent expresses the warming effect of different gases in a common unit. These are fictional assumptions for a classroom exercise.',
            'The baseline estimate is 300 tonnes and project emissions are 220 tonnes. The difference is 80 tonnes. Now suppose the team identifies five tonnes of additional emissions outside the immediate boundary caused by the activity. In this simplified example, subtracting those five leaves 75 tonnes. Effects displaced outside a project boundary are often discussed as leakage.',
            'An alternative baseline of 0.26 changes the result. At the same level of service, baseline emissions would be 260 tonnes. Subtract 220 and five to get 35 tonnes. A small change to a baseline assumption has more than halved the estimate. Neither result establishes a quantity of credits. Real methodologies can require other adjustments, tests and programme decisions.',
          ],
        },
        { type: 'h2', text: 'Design monitoring before the first reporting period' },
        {
          type: 'p',
          text: 'For each parameter, specify the quantity, unit, instrument, recording frequency, data owner and quality check. For heat output, you might need the meter location and how readings are converted into useful heat. For fuel, identify whether records show purchases, consumption or changes in storage. Check the methodology for required measurements and frequencies.',
        },
        {
          type: 'p',
          text: 'Think through a meter failure. Who notices it? Is there a backup? Who records the start and end of the gap? Which procedure applies to missing data? Write the answer while the equipment is functioning. An improvised estimate could be inconsistent with programme rules.',
        },
        {
          type: 'p',
          text: 'Preserve the link between raw observations and the reported result. A monthly total may depend on daily logs, calibration history and corrections for abnormal operating conditions. Keep a versioned record of corrections and approvals. This makes it possible to identify which periods are affected when an error is discovered.',
        },
        { type: 'h2', text: 'Review impacts and responsibilities' },
        {
          type: 'p',
          text: 'Identify who owns the equipment, who controls the site and who can authorise access to records. Discuss rights to claimed outcomes with qualified advisers. Identify groups affected by the activity and document how questions, complaints or adverse impacts will be handled. The programme and local context determine which safeguards apply.',
        },
        {
          type: 'p',
          text: 'A draft document represents a plan. A monitoring report later describes what actually happened. Under Verra’s VCS programme, an approved independent body must validate the project description. Kai Prakriti’s role is limited to advisory and document preparation. It does not provide or arrange verification. No project outcome or credit issuance is assured.',
        },
        { type: 'h2', text: 'Try it yourself — production falls' },
        {
          type: 'p',
          text: 'Last year an old boiler emitted 300 tonnes while supplying 1,000 heat units. This year a replacement emitted 176 tonnes while supplying 800 units. Why might a claim of 124 tonnes saved be misleading?',
        },
        {
          type: 'details',
          summary: 'Reveal the reasoning',
          text: 'Output also changed. At a hypothetical baseline rate of 0.30 per unit, producing 800 units would have emitted 240 tonnes. The comparison becomes 240 minus 176, or 64 tonnes, before any other adjustments. This assumes the old rate remains appropriate and comparable. Test that assumption before relying on it.',
        },
        { type: 'h2', text: 'Practice workshop' },
        { type: 'h3', text: 'Test an investment story' },
        {
          type: 'p',
          text: 'A factory plans to retrofit equipment next year. Its board approved a budget in March. A supplier quote is dated January. The first internal discussion of carbon revenue is recorded in June. A draft project description says the investment depended on carbon income.',
        },
        {
          type: 'p',
          text: 'Draw a timeline. Which parts are supported by records? What would you ask before repeating the claim?',
        },
        {
          type: 'details',
          summary: 'Compare your first answer',
          text: 'The documents establish three dated events. They do not establish whether the budget was conditional, when a binding commitment occurred or whether carbon revenue influenced the decision. Request contemporaneous investment papers and check the programme’s rules on timing and eligibility. Do not rewrite the history to fit a proposed conclusion.',
        },
        {
          type: 'p',
          text: 'A second technical proposal comes to light with lower cost and lower expected savings. What belongs in the alternatives section?',
        },
        {
          type: 'details',
          summary: 'Review the second decision',
          text: 'Describe both options on the same service basis. Include realistic operating costs, technical constraints and the information available at the time. Explain why each alternative was considered or rejected and flag missing evidence. Programme-specific tests still govern the final assessment.',
        },
      ],
      checklist: [
        'Describe the activity, site, dates and service delivered.',
        'Check current programme rules and methodology conditions.',
        'Document plausible alternatives and assess additionality.',
        'Specify meters, records, gaps, safeguards and responsible people.',
        'Label all forecasts as estimates and keep them distinct from issued credits.',
      ],
      sourcesNote:
        'Checked 23 December 2026. Examples and practice figures are fictional. For a live decision, confirm which current rules and methods apply to your circumstances.',
      sources: [
        {
          label: 'Verra · Project description and monitoring ↗',
          url: 'https://verra.org/programs/verified-carbon-standard/project-description-and-monitoring-report/',
        },
        {
          label: 'Verra · Verified Carbon Standard programme ↗',
          url: 'https://verra.org/programs/verified-carbon-standard/',
        },
      ],
    },
  },
  {
    index: 4,
    num: '05',
    slug: 'esg-training',
    title: 'ESG team training',
    heroTitle: 'ESG team training',
    summary:
      'Walk data owners through inventory boundaries, source records and consistent calculation methods.',
    ledgerCitationLabel: 'GHG Protocol · checked 23 Dec 2026 ↗',
    ledgerCitationUrl: 'https://ghgprotocol.org/corporate-standard',
    showKicker: false,
    backLabel: '← All advisory services',
    lead: 'Consultants and internal teams responsible for ESG data.',
    sections: [
      {
        heading: 'What to bring',
        text: 'An anonymised reporting example and the questions your team struggles to answer.',
      },
      {
        heading: 'What you receive',
        text: 'A tailored workshop, a worked example and a checklist participants can use for their next reporting cycle.',
      },
    ],
    faq: {
      summary: 'How does this differ from Academy?',
      text: 'Team training works with your existing process. Academy is the upcoming online subscription option.',
    },
    citationLabel: 'GHG Protocol · checked 23 Dec 2026 ↗',
    citationUrl: 'https://ghgprotocol.org/corporate-standard',
    ctaLabel: 'Discuss this work ↗',
    relatedGuideLabel: 'Which people are included in your workforce figures? ↗',
    relatedGuidePath: '/insights/workforce-reporting',
    paper: {
      kicker: 'ILLUSTRATIVE EXAMPLE',
      title: 'Training a new data owner',
      intro:
        'An analyst inherits a workbook without instructions. Use one anonymised reporting month as a practical exercise.',
      steps: [
        'Locate the original activity record and confirm its unit.',
        'Rebuild the calculation without copying the reported total.',
        'Explain any difference and write down the correction steps.',
      ],
      outputHeading: 'Example output',
      outputText: 'A handover checklist that a colleague can use during the next reporting period.',
      image: V14_MEDIA.topic4,
      imageAlt: 'Learner taking notes beside a laptop',
    },
  },
  {
    index: 5,
    num: '06',
    slug: 'esg',
    title: 'BRSR preparation for smaller teams',
    heroTitle: 'BRSR preparation for smaller teams',
    summary:
      'Start with a short list of indicators and a record of who supplies each figure. Expand the file as buyer requests change.',
    ledgerCitationLabel: 'SEBI · checked 23 Dec 2026 ↗',
    ledgerCitationUrl:
      'https://www.sebi.gov.in/sebi_data/attachdocs/jan-2026/1769776024792.pdf#page=27',
    showKicker: true,
    backLabel: '← All advisory services',
    lead: 'Smaller companies setting up an ESG reporting process for customer requests.',
    sections: [
      {
        heading: 'What to bring',
        text: 'One customer questionnaire, your current registers and a list of reporting deadlines.',
      },
      {
        heading: 'What you receive',
        text: 'A prioritised action plan, an owner for each indicator and a schedule for reviewing progress.',
      },
    ],
    faq: {
      summary: 'Do we need a full reporting system to begin?',
      text: 'Start with the indicators your customer requests. We flag gaps and identify which records can be reused.',
    },
    citationLabel: 'SEBI · checked 23 Dec 2026 ↗',
    citationUrl: 'https://www.sebi.gov.in/sebi_data/attachdocs/jan-2026/1769776024792.pdf#page=27',
    ctaLabel: 'Discuss this work ↗',
    relatedGuideLabel: 'Can a colleague reproduce your BRSR figure? ↗',
    relatedGuidePath: '/insights/brsr-evidence',
    paper: {
      kicker: 'ILLUSTRATIVE EXAMPLE',
      title: 'Prioritising a customer questionnaire',
      intro:
        'A supplier receives a request covering emissions, workforce practices and governance. Some answers are already held in separate departments.',
      steps: [
        'Group questions by topic and assign a responsible person.',
        'Mark each response as documented, estimated or missing.',
        'Agree a due date and reviewer for the gaps that affect the customer response.',
      ],
      outputHeading: 'Example output',
      outputText:
        'A response tracker with evidence links and a follow-up schedule for recurring requests.',
      image: V14_MEDIA.topic1,
      imageAlt: 'Calculator and statements laid out for review',
    },
    study: {
      kicker: 'LEARNING GUIDE · ALLOW 15–20 MINUTES WITH EXERCISES · 23 DEC 2026',
      blocks: [
        { type: 'h2', text: 'What does ESG mean for an ordinary business?' },
        {
          type: 'p',
          text: 'Imagine a small factory that dyes cloth. It draws water from a borewell, employs people who handle chemicals and sells fabric to a large retailer. After a dry summer, residents ask about water availability. Workers ask for better training. The retailer wants to know who checks environmental claims. These are three different ways of looking at the same operation.',
        },
        {
          type: 'p',
          text: 'Environmental, social and governance (ESG) is a way of organising questions about a business. Environmental questions consider resources, pollution and ecosystems. Social questions consider people affected by the business, including workers and nearby communities. Governance asks who makes decisions, what checks exist and how problems are escalated. A useful report connects these questions to actions and evidence.',
        },
        { type: 'h2', text: 'Look at one decision through all three lenses' },
        {
          type: 'p',
          text: 'The factory proposes reusing rinse water. An environmental review might examine freshwater withdrawals, wastewater quality and energy use. Reusing water could require extra pumping. Record the trade-off instead of highlighting only the most flattering result.',
        },
        {
          type: 'p',
          text: 'A social review asks whether workers face new handling risks, whether operators understand the controls and how complaints are handled. A training attendance sheet can establish that someone attended. It cannot establish that the person can operate the new system safely. Choose evidence that actually answers the question.',
        },
        {
          type: 'p',
          text: 'A governance review asks who approved the change, who is authorised to stop a faulty process and who checks the monthly readings. If the same person records a value, edits the workbook and approves a public statement, discuss where a second review could catch mistakes. Simple controls can be useful even in a small team.',
        },
        { type: 'h2', text: 'Decide which issues matter' },
        {
          type: 'p',
          text: 'Materiality is the process of deciding which topics are significant enough to influence reporting or decisions. Start by naming the audience. An investor may need to understand how water shortages could interrupt production and affect cash flows. A community may want to understand the effects of extraction on local water availability. Both questions matter, but the evidence and perspective differ.',
        },
        {
          type: 'p',
          text: 'The Global Reporting Initiative (GRI) standards focus on an organisation’s significant impacts on the economy, environment and people. The International Sustainability Standards Board (ISSB) focuses its disclosure standards on sustainability-related risks and opportunities relevant to investors and other providers of capital. Check which framework applies before designing a questionnaire. A request for information from a customer does not automatically impose an entire reporting framework.',
        },
        {
          type: 'p',
          text: 'For the dyeing plant, interview production staff, purchasing, worker representatives and people responsible for local complaints. Compare their concerns with incident records and operating constraints. Record the reason a topic was prioritised or deferred. A colourful chart is optional. The reasoning behind the priorities is essential.',
        },
        { type: 'h2', text: 'Translate a concern into something measurable' },
        {
          type: 'p',
          text: 'Take water use. A vague objective such as “use less water” leaves the team unsure what to collect. Define the point of measurement, unit, buildings covered and time period. A cubic metre is 1,000 litres. Record whether the number represents water taken from a source, water discharged or water circulated internally. Reusing the same water twice can otherwise look like two new withdrawals.',
        },
        {
          type: 'p',
          text: 'For a social topic, define the group before computing the percentage. Does training coverage include permanent staff, agency workers, contractors or everyone who enters a particular work area? Decide who belongs in the total population. Keep personal details in restricted records and share only the aggregate needed for the exercise.',
        },
        {
          type: 'p',
          text: 'For governance, count decisions that were followed through. A committee may meet often without resolving any recurring issue. Track overdue actions, the age of unresolved items and whether evidence supported closure. A falling count deserves investigation if the team changed how it records complaints.',
        },
        {
          type: 'example',
          heading: 'Worked example — water and production',
          paragraphs: [
            'In month one, the plant withdraws 900 cubic metres and makes 300 rolls of identical cloth. In month two, withdrawals rise to 960 cubic metres and output reaches 400 rolls. The first intensity is 3 cubic metres per roll. The second is 2.4.',
            'Water per roll falls by 0.6 divided by 3, or 20%. Total withdrawal rises by 60 divided by 900, approximately 6.7%. A production manager might focus on efficiency while residents care about additional extraction. Report both. If the second month involved smaller rolls or different fabrics, investigate comparability before attributing the result to the reuse system.',
            'A careful statement would identify the two months, site, production unit and source meter. It would note that the example does not establish a long-term trend or prove a cause. To evaluate the equipment, compare similar production runs, check the meter and consider other changes such as maintenance.',
          ],
        },
        { type: 'h2', text: 'Design a manageable first reporting cycle' },
        {
          type: 'p',
          text: 'Choose one decision and one owner. Ask for an existing source record before introducing a new form. A water statement may cover several buildings. A staff register may use a different cut-off date from payroll. A supplier code of conduct describes expectations but does not prove conditions at a site. Record the limitations beside the evidence while they are still fresh.',
        },
        {
          type: 'p',
          text: 'Build a small register. Give each indicator a definition, unit, reporting boundary, source, responsible person and review date. Add a field for missing evidence. Mark unknowns as pending and distinguish them from a measured zero. A blank complaints register might mean there were no complaints or that workers lacked a usable reporting channel.',
        },
        {
          type: 'p',
          text: 'Before circulating the report, give one number to a colleague who did not prepare it. Ask them to recreate the calculation and explain what it leaves out. If they cannot find the underlying evidence, improve the record before polishing the presentation.',
        },
        { type: 'h2', text: 'From reporting to management' },
        {
          type: 'p',
          text: 'Suppose the plant’s review shows that a large proportion of water use occurs during changeovers between colours. The next action might be to compare cleaning cycles on similar jobs. Name a person responsible for the trial, decide what success looks like and record the date on which management will review it. Check that the trial does not introduce a new quality or worker concern.',
        },
        {
          type: 'p',
          text: 'A reporting cycle becomes valuable when it changes a decision. In the next period, compare the actual result with the initial expectation and explain any difference. Keep unsuccessful trials in the record. They can prevent another team from repeating a costly mistake.',
        },
        { type: 'h2', text: 'Test your judgement — training coverage' },
        {
          type: 'p',
          text: 'A chart shows 90 of 100 permanent staff completed training. A further 20 contractors work in the same area, but their training records have not arrived. Can the site claim that 90% of everyone working there has completed training?',
        },
        {
          type: 'details',
          summary: 'Reveal the reasoning',
          text: 'Only 90% of permanent staff is supported. Across the 120 people, 90 confirmed completions represent 75%. The contractor results remain unknown. Confirm that the groups do not overlap and whether all 120 people were required to attend before reporting a site-wide rate.',
        },
        { type: 'h2', text: 'Practice workshop' },
        { type: 'h3', text: 'Choose what to investigate first' },
        {
          type: 'p',
          text: 'A factory announces that water use per item fell. Its local community reports lower well levels. An internal log also shows three complaints about night-time tanker movements. The site has no evidence yet that links the factory to the well levels.',
        },
        {
          type: 'p',
          text: 'Make three columns labelled environment, people and oversight. In each column separate an observation from an inference. Name a record that would help test the inference.',
        },
        {
          type: 'details',
          summary: 'Compare your first answer',
          text: 'Water intensity is an observation if supported by comparable production records. An effect on wells remains a hypothesis. Compare measured withdrawals, rainfall and relevant groundwater information with appropriate specialist input. Complaints establish concerns, not their cause. Review tanker logs and ask how complaints are acknowledged. For oversight, assign a named person to follow up and set a review date.',
        },
        {
          type: 'p',
          text: 'Draft a public sentence limited to what the evidence supports. Then write a separate internal action for the next management meeting.',
        },
        {
          type: 'details',
          summary: 'Review the second decision',
          text: 'A cautious statement would give the measured change, period and sites, and acknowledge the unresolved community concern. The internal action would ask the site lead to reconcile extraction readings, investigate tanker movements and report progress by an agreed date.',
        },
      ],
      checklist: [
        'State the decision, audience and framework.',
        'List the affected people and environmental resources.',
        'Define each indicator, unit and population before calculating.',
        'Compare totals with intensity and document relevant trade-offs.',
        'Assign a follow-up action, owner and review date.',
      ],
      sourcesNote:
        'Checked 23 December 2026. Examples and practice figures are fictional. For a live decision, confirm which current rules and methods apply to your circumstances.',
      sources: [
        {
          label: 'Global Reporting Initiative · Universal Standards ↗',
          url: 'https://www.globalreporting.org/standards/standards-development/universal-standards/',
        },
        {
          label: 'IFRS Foundation · General sustainability disclosures ↗',
          url: 'https://www.ifrs.org/issued-standards/ifrs-sustainability-standards-navigator/ifrs-s1-general-requirements/',
        },
      ],
    },
  },
];

export type V14InsightCategory = 'all' | 'climate' | 'people' | 'governance' | 'trade';

export interface V14Insight {
  slug: string;
  key: Exclude<V14InsightCategory, 'all'>;
  categoryLabel: string;
  title: string;
  excerpt: string;
  essaySections: { heading: string; text: string }[];
  essaySourceLabel: string;
  essaySourceUrl: string;
  readNextLabel: string;
  readNextPath: string;
  exerciseBlocks: V14StudyBlock[];
  checklist: string[];
  sources: { label: string; url: string }[];
  continueLabel: string;
  continuePath: string;
  featuredBg?: boolean;
}

export const V14_INSIGHT_FILTERS: { id: V14InsightCategory; label: string }[] = [
  { id: 'all', label: 'All guides' },
  { id: 'climate', label: 'Environment & carbon' },
  { id: 'people', label: 'People & workplace' },
  { id: 'governance', label: 'Governance & reporting' },
  { id: 'trade', label: 'Trade & CBAM' },
];

export const V14_INSIGHTS: V14Insight[] = [
  {
    slug: 'cbam-buyer-request',
    key: 'trade',
    categoryLabel: 'Trade & CBAM',
    title: 'Your EU buyer wants emissions data. Where do you start?',
    excerpt: 'Turn an open-ended request into a list of records your plant can provide.',
    featuredBg: true,
    essaySections: [
      {
        heading: 'Confirm the product first',
        text: 'Ask the buyer for the goods code, delivery period and requested units. Match a shipment to the producing installation. If a trading company supplied the goods, trace them back to the facility before attributing emissions.',
      },
      {
        heading: 'Build one traceable row',
        text: 'Start with one product and one period. Record output, fuel quantities, units and source documents. Keep estimates identifiable. Ask the importer to confirm the applicable scope and reporting method before repeating the exercise across products.',
      },
    ],
    essaySourceLabel: 'European Commission · CBAM · checked 23 Dec 2026 ↗',
    essaySourceUrl: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en',
    readNextLabel: 'Where do purchased goods end and freight emissions begin? ↗',
    readNextPath: '/insights/scope-3-purchases-freight',
    exerciseBlocks: [
      { type: 'h2', text: 'What to do with an incomplete request' },
      {
        type: 'p',
        text: 'An exporter receives a message asking for “the carbon figure for last quarter”. The customer has listed purchase orders but omitted the goods codes, sites and method. A fast answer might create a second round of work. A short clarification can prevent a mismatch.',
      },
      {
        type: 'p',
        text: 'The European Union (EU) Carbon Border Adjustment Mechanism (CBAM) concerns emissions attributed to covered goods. A customer might also be asking for a product footprint for its own purchasing programme. The same product can appear in both conversations. Ask which purpose applies before choosing a file.',
      },
      {
        type: 'example',
        heading: 'A sample reply',
        paragraphs: [
          '“Could you confirm the product codes, the period and the version of the template your team is using? We can trace the orders to two facilities. We will identify any records still outstanding and agree a date for the completed response.”',
          'This reply acknowledges the request, explains the issue and avoids promising an unsupported result. It gives the buyer a specific action. If the buyer cannot identify the code, ask who handles import classification.',
        ],
      },
      { type: 'h2', text: 'A short exercise in tracing a shipment' },
      {
        type: 'p',
        text: 'An order contains 50 tonnes. Dispatch records show that 32 came from site A and 18 from site B. The production workbook covers only A. What percentage of the order can you currently connect to production evidence?',
      },
      {
        type: 'p',
        text: 'Thirty-two divided by 50 gives 64%. That is a coverage figure by mass. It is not a percentage of emissions. If the products at B have a different intensity, the missing share of emissions will differ. Show the missing 18 tonnes explicitly.',
      },
      { type: 'h2', text: 'What to keep after the reply' },
      {
        type: 'p',
        text: 'Save the buyer’s request alongside the file version, scope assumptions and approved response. If supplier records arrive later, check which deliveries they affect. Give the customer a short change note so it can identify the superseded attachment.',
      },
    ],
    checklist: [
      'Confirm purpose and classification.',
      'Match shipment weight to sites.',
      'Record missing quantities separately.',
      'Keep the approved version and recipient list.',
    ],
    sources: [
      {
        label: 'European Commission · CBAM legislation and guidance ↗',
        url: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-legislation-and-guidance_en',
      },
      {
        label: 'European Commission · Sector guidance ↗',
        url: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism/cbam-sectors_en',
      },
      {
        label: 'European Commission · Operator template, 18 December 2026 ↗',
        url: 'https://taxation-customs.ec.europa.eu/news/cbam-operators-emissions-report-template-now-available-2026-12-18_en',
      },
    ],
    continueLabel: 'Continue to the full guide and advisory options ↗',
    continuePath: '/advisory/cbam',
  },
  {
    slug: 'scope-3-purchases-freight',
    key: 'climate',
    categoryLabel: 'Environment & carbon',
    title: 'Where do purchased goods end and freight emissions begin?',
    excerpt: 'Check one supplier invoice before adding freight to your Scope 3 inventory.',
    essaySections: [
      {
        heading: 'Trace the journey',
        text: 'Take one delivery of steel. List the supplier, product mass, dispatch point, destination and carrier. Mark which transport legs the supplier’s emissions figure already includes.',
      },
      {
        heading: 'Check the boundary',
        text: 'Compare the supplier figure with the freight calculation. Where both include the same leg, flag the overlap before aggregating. Document how you applied the GHG Protocol guidance for purchased goods and upstream transport.',
      },
    ],
    essaySourceLabel: 'GHG Protocol · Scope 3 guidance · checked 23 Dec 2026 ↗',
    essaySourceUrl: 'https://ghgprotocol.org/scope-3-calculation-guidance-2',
    readNextLabel: 'Which people are included in your workforce figures? ↗',
    readNextPath: '/insights/workforce-reporting',
    exerciseBlocks: [
      { type: 'h2', text: 'Follow one physical delivery' },
      {
        type: 'p',
        text: 'Scope 3 covers indirect value-chain emissions outside the purchased energy accounted for in Scope 2. The Greenhouse Gas Protocol separates sources into categories. Category 1 concerns purchased goods and services. Category 4 concerns upstream transportation and distribution. Check the boundaries of each category and the specific transaction before classifying it.',
      },
      {
        type: 'p',
        text: 'A buyer receives a supplier footprint labelled “delivered steel”. The same buyer has already estimated freight from carrier records. If the supplier number includes delivery to the buyer’s facility, combining both figures without checking could count the same journey twice.',
      },
      {
        type: 'example',
        heading: 'Calculate transport activity first',
        paragraphs: [
          'A carrier moves eight tonnes for 150 kilometres, then six tonnes for 50 kilometres after a partial delivery. A tonne-kilometre represents moving one tonne one kilometre. The first leg contributes 1,200 tonne-kilometres and the second 300. The total is 1,500.',
          'Using the original eight tonnes for 200 kilometres would give 1,600. It would count two tonnes after they left the truck. Neither activity result tells you the emissions without a suitable factor. Document vehicle type, route basis and whether the chosen method accounts for empty running.',
        ],
      },
      { type: 'h2', text: 'Three useful questions for a supplier' },
      {
        type: 'p',
        text: 'Where does the reported boundary end? What unit is used for the product quantity? Does the footprint include distribution to the first warehouse, the final receiving site or neither? Ask for a diagram or a written boundary statement and store it with the record.',
      },
      {
        type: 'p',
        text: 'If the supplier cannot separate an included transport leg, flag the overlap. Avoid subtracting an unrelated estimate just to produce a clean spreadsheet. A documented uncertainty is easier to review than a hidden assumption.',
      },
    ],
    checklist: [
      'Sketch the route from supplier to receiving site.',
      'Record changes in load on each leg.',
      'Compare the supplier boundary with transport records.',
      'Check category guidance and document exclusions.',
    ],
    sources: [
      { label: 'GHG Protocol · Corporate Standard ↗', url: 'https://ghgprotocol.org/corporate-standard' },
      { label: 'GHG Protocol · Scope 2 guidance ↗', url: 'https://ghgprotocol.org/scope-2-guidance' },
      {
        label: 'GHG Protocol · Scope 3 calculation guidance ↗',
        url: 'https://ghgprotocol.org/scope-3-calculation-guidance-2',
      },
    ],
    continueLabel: 'Continue to the full guide and advisory options ↗',
    continuePath: '/advisory/ghg-accounting',
  },
  {
    slug: 'workforce-reporting',
    key: 'people',
    categoryLabel: 'People & workplace',
    title: 'Which people are included in your workforce figures?',
    excerpt: 'Give HR and operations a common definition before comparing headcounts.',
    essaySections: [
      {
        heading: 'Compare like with like',
        text: 'Ask HR and the site manager to count people on the same date. Compare the sites covered, employee and worker categories, and whether either list includes contractors. Preserve distinctions required by the reporting template.',
      },
      {
        heading: 'Make differences visible',
        text: 'For each category, record opening headcount, joiners, departures and transfers. Reconcile the closing figure to the relevant register. Use totals in the reporting file and keep identifiable personnel records with HR.',
      },
    ],
    essaySourceLabel: 'SEBI · BRSR format · checked 23 Dec 2026 ↗',
    essaySourceUrl:
      'https://www.sebi.gov.in/sebi_data/attachdocs/jan-2026/1769776024792.pdf#page=161',
    readNextLabel: 'Can a colleague reproduce your BRSR figure? ↗',
    readNextPath: '/insights/brsr-evidence',
    exerciseBlocks: [
      { type: 'h2', text: 'A headcount is a measurement at a point in time' },
      {
        type: 'p',
        text: 'A business has 80 workers on the last day of March. A training spreadsheet contains 105 people who attended during the year. Neither number is necessarily wrong. Some employees left before the year end and others joined late. The period and population determine what the comparison means.',
      },
      {
        type: 'p',
        text: 'Human resources (HR) staff can often reconcile a workforce figure without circulating personal records. Start by agreeing the entity, locations, worker categories and cut-off. Ask for totals by category and a reconciliation prepared by the people who are authorised to see the personal data.',
      },
      {
        type: 'example',
        heading: 'Follow a workforce through the year',
        paragraphs: [
          'A location opens with 90 people. Twelve join, 15 leave and seven move to another location in the same company. The closing location count is 80, assuming no other changes. The seven transfers reduce the location total without reducing the combined company total.',
          'A company-level worksheet that treats transfers as departures can overstate turnover. Match the origin and destination entries. Look for movement dates near the year end, where one location may record an exit before another records a start.',
        ],
      },
      { type: 'h2', text: 'How to protect the people behind the totals' },
      {
        type: 'p',
        text: 'A small subgroup can be identifiable even when the table contains no names. Consider the audience, required level of detail and access permissions before distributing a breakdown. Ask the responsible team to handle any sensitive reconciliation. Record the result of its review rather than copying the personnel file into the reporting folder.',
      },
      { type: 'h2', text: 'Write the definition next to the result' },
      {
        type: 'p',
        text: 'An example internal label might read “people assigned to the site at the close of 31 March, excluding visitors, based on the personnel register”. Then state which additional categories are tracked elsewhere. Compare this working definition with the precise disclosure instructions before publication.',
      },
    ],
    checklist: [
      'Confirm the date and population.',
      'Separate site transfers from company departures.',
      'Keep personal records restricted.',
      'Document the approved definition and remaining gaps.',
    ],
    sources: [
      {
        label: 'Global Reporting Initiative · Universal Standards ↗',
        url: 'https://www.globalreporting.org/standards/standards-development/universal-standards/',
      },
      {
        label: 'IFRS Foundation · General sustainability disclosures ↗',
        url: 'https://www.ifrs.org/issued-standards/ifrs-sustainability-standards-navigator/ifrs-s1-general-requirements/',
      },
    ],
    continueLabel: 'Continue to the full guide and advisory options ↗',
    continuePath: '/advisory/esg',
  },
  {
    slug: 'brsr-evidence',
    key: 'governance',
    categoryLabel: 'Governance & reporting',
    title: 'Can a colleague reproduce your BRSR figure?',
    excerpt: 'Build a record of who prepared each indicator and how it was calculated.',
    essaySections: [
      {
        heading: 'Start with one number',
        text: 'Choose electricity use for one site. List the reporting period, meter identifiers, invoice references, unit conversions and any estimates. Keep an owner and a review date beside the calculation.',
      },
      {
        heading: 'Try a handover',
        text: 'Give a colleague the source records and calculation notes. Ask them to recreate the number without the final spreadsheet. A difference may reveal an omitted invoice or a changed boundary. Record the correction and who approved it.',
      },
    ],
    essaySourceLabel: 'SEBI · Reporting framework · checked 23 Dec 2026 ↗',
    essaySourceUrl:
      'https://www.sebi.gov.in/sebi_data/attachdocs/jan-2026/1769776024792.pdf#page=27',
    readNextLabel: 'Your EU buyer wants emissions data. Where do you start? ↗',
    readNextPath: '/insights/cbam-buyer-request',
    exerciseBlocks: [
      { type: 'h2', text: 'A test that takes one colleague and one figure' },
      {
        type: 'p',
        text: 'Business Responsibility and Sustainability Reporting (BRSR) draws on records from several teams. A useful preparation exercise is to hand one indicator to a colleague and let them recreate it without seeing the final total. The places where they stop are often more informative than the final answer.',
      },
      {
        type: 'p',
        text: 'Choose a figure with a clear source, such as electricity purchased during a defined quarter. Give your colleague the site list, unit definition and source folder. Ask them to keep a note of every assumption they had to make.',
      },
      {
        type: 'example',
        heading: 'When a difference is a clue',
        paragraphs: [
          'The preparer’s workbook shows 74,500 kilowatt-hours. A colleague calculates 76,000. The difference is 1,500. Search the invoice list for the amount and check whether any entries were cancelled, replaced or recorded in another period.',
          'Imagine the difference matches a credit note. Does it adjust the quantity of energy or only the amount paid? A billing discount need not change the physical consumption. Read the reason for the adjustment and retain the source that explains the decision.',
        ],
      },
      { type: 'h2', text: 'Write a useful exception note' },
      {
        type: 'p',
        text: 'A good note identifies the two totals, the reason for the difference, the corrected treatment and who reviewed it. It also states whether the change affects another figure. Electricity may feed both an energy table and a greenhouse gas calculation. Correcting only one table leaves a second inconsistency.',
      },
      { type: 'h2', text: 'Repeat the test on a narrative statement' },
      {
        type: 'p',
        text: 'Ask where the report supports a claim that all locations use a particular procedure. A policy document can establish that the procedure exists. To show site coverage, look for evidence that the procedure was implemented. If implementation is still being rolled out, name the sites or proportion covered and date the statement.',
      },
    ],
    checklist: [
      'Choose a figure without revealing the answer.',
      'Record every unstated assumption.',
      'Trace discrepancies to source evidence.',
      'Update related disclosures and retain a review note.',
    ],
    sources: [
      {
        label: 'Securities and Exchange Board of India · Master circular and reporting formats ↗',
        url: 'https://www.sebi.gov.in/sebi_data/attachdocs/jan-2026/1769776024792.pdf',
      },
      {
        label: 'SEBI · Frequently asked questions ↗',
        url: 'https://www.sebi.gov.in/sebi_data/faqfiles/apr-2025/1745399101865.pdf#page=18',
      },
    ],
    continueLabel: 'Continue to the full guide and advisory options ↗',
    continuePath: '/advisory/brsr',
  },
];
