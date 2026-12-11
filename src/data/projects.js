// Add new projects here. Each `ascii` is a small glyph drawing (keep it ~24 cols x 9 rows).
// Every String.raw` must end with a closing backtick before the comma: `,

export const projects = [
  {
    title: "Swarasahayi",
    description:
      "A voice-first Malayalam assistant that lets frontline workers like fish sellers, auto drivers and salon staff talk to customers in Hindi, Tamil or English through live translation, and practice spoken English with a tutor.",
    url: "https://swarasahayi.vercel.app/",
    tags: ["Machine-Translation", "Accessibility", "Voice-First"],
    ascii: String.raw`
 .----------------.
( "meen fresh aa!" )
 '---.------------'
     |
 _.|||.||||||.|||._  )))
         |  live
   .-----+-----.
   v     v     v
 [HI]  [TA]  [EN]   :)  `,
  },
  {
    title: "Elle",
    description:
      "Compares two versions of a contract and explains every change, citing the exact sentence in both versions and saying 'unclear' rather than guessing.",
    url: "https://elle-rho.vercel.app/",
    tags: ["Contract-Comparison", "Citations", "Explainable-AI"],
    ascii: String.raw`
 .--------.   .--------.
 | v1     |   | v2     |
 | ~~~~~~ |   | ~~~~~~ |
 | -30 d  |-->| +60 d  |
 | ~~~~   |   | ~~~~~~ |
 '--------'   '--------'
  [ cl 4.2 -> cited   ]
  [ cl 7.1 -> unclear ]
              ? no guess`,
  },
  {
    title: "Ushma",
    description:
      "Cloud-based early-warning system that tracks sea-surface temperature over the Arabian Sea, Bay of Bengal and Indian coast, detects marine heatwaves, forecasts their onset 1, 2 and 4 weeks ahead, and emails alerts to subscribers.",
    url: "https://d1yzeq8cz4frw0.cloudfront.net/app/#/",
    tags: ["Marine-Heatwave-Forecasting", "Early-Warning-System", "AWS"],
    ascii: String.raw`
     .-.        ! ! !
     |#|  31C  .------.
     |#|       |\    /|
     |#|       | '--' |
    (###)      '------'
 ~^~^~^~^~^~^~^~^~^~^~^~
   ~^~  sst +1.8C  ~^~
  wk1 . wk2 . wk4 > alert`,
  },
  {
    title: "Fact vs. Non-Fact Classifier",
    description:
      "A machine learning web app that classifies text as Fact or Non-Fact using T5 embeddings and an SVM classifier.",
    url: "https://fact-nonfact-classifier.streamlit.app/",
    tags: ["T5", "SVM", "Streamlit"],
    ascii: String.raw`
 .--------------------.
 | "the moon is made  |
 |   of cheese..."    |
 '---------.----------'
           |  T5 + SVM
      .----'----.
      v         v
  [ FACT ]  [ NON-FACT ]
              * ding *  `,
  },
  {
    title: "Fiscal Insight",
    description:
      "A GenAI financial decision-learning tool built on AWS PartyRock (Claude via Bedrock) that helps women map their cash flow, assess risk, and build a resilience plan, without ever recommending specific investments.",
    url: "https://partyrock.aws/u/Navnita/qYPqnaw9L/Fiscal-Insight",
    tags: ["Claude", "Bedrock", "PartyRock"],
    ascii: String.raw`
                     _.o
                _.o-'
     o.     _.o'        .-.
       'o.o'           ( $ )
                        '-'
   ___  ___  ___  ___
  |$$$||$$$||$$$||$$$|
  '---''---''---''---'
   cash  risk  plan  :) `,
  },
];
