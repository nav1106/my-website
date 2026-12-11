// Add new projects here. Each `ascii` is a small glyph drawing (keep it ~24 cols x 9 rows).

export const projects = [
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
