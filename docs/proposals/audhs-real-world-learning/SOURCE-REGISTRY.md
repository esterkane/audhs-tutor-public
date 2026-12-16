# Source and evidence registry: knowledge representation and retrieval

Checked 2026-12-13. "Read" means the cited part was opened, not that the whole work was reviewed. Access and
licence describe what the page said. Nothing listed here was ingested, except project-authored notes that
paraphrase the W3C pages marked "used".

## Learning resources

| Priority | Resource | Good for | Access and licence | Status |
|---|---|---|---|---|
| 1 | [RDF 1.1 Primer](https://www.w3.org/TR/rdf11-primer/) (2014) | Triples, names, graphs | Open; W3C document rules. Copying requires link, notice and status; derivatives are restricted | Read, used |
| 1 | [RDF Schema 1.1](https://www.w3.org/TR/rdf-schema/) (2014) | Subclass, domain, range | Open; W3C document rules | Read, used |
| 1 | [Ontology Development 101](https://protege.stanford.edu/publications/ontology_development/ontology101-noy-mcguinness.html) (Noy, McGuinness) | Scope, class design; next ontology lesson | Open to read; no licence found, so link only | Read in part |
| 1 | [An Introduction to Ontology Engineering](https://people.cs.uct.ac.za/~mkeet/OEbook/) (Keet) | Textbook with exercises and answers | Free. v1.5 reported as CC BY 4.0, v1 as CC BY-NC-SA 4.0; confirm the version before reuse | Search result only |
| 2 | [SPARQL 1.1 Query](https://www.w3.org/TR/sparql11-query/) (2013) | Pattern queries, property paths | Open; W3C document rules | §2 and §9 read, used |
| 2 | [SPARQL 1.1 Entailment Regimes](https://www.w3.org/TR/sparql11-entailment/) (2013) | Stated versus inferred answers | Open; W3C document rules | Read in part, used |
| 2 | [SHACL](https://www.w3.org/TR/shacl/) (2017) | Validation | Open; W3C document rules | Read in part, used |
| 2 | [Knowledge Graphs](https://kgbook.org/) (Hogan et al., 2021) | Reference book | HTML free to read; all rights reserved, so link only | Read in part |
| 2 | [openHPI: Knowledge Graphs](https://open.hpi.de/courses/knowledgegraphs2023) (Sack) | Structured lectures, Europe | Self-study; graded work unavailable; enrolment needed for some parts | Page read |
| 2 | [Mannheim IE 650](https://www.uni-mannheim.de/dws/teaching/course-details/courses-for-master-candidates/course-archive/hws-2023/ie-650-knowledge-graphs), [TU Dresden](https://iccl.inf.tu-dresden.de/web/Knowledge_Graphs_(WS2024)/en) | Slides plus exercise sheets, Europe | Public pages; licence not checked | Search result only |
| 3 | [OWL 2 Primer](https://www.w3.org/TR/owl2-primer/) (2012) | Formal semantics, later | Open; W3C document rules | Read in part |
| 3 | [CS224W](https://web.stanford.edu/class/cs224w/) | Graph ML, later | Slides and assignments public; videos for enrolled students | Page read |
| 3 | [Introduction to Information Retrieval](https://nlp.stanford.edu/IR-book/) | Word search, ranking, evaluation | Not verified: host refused connections | Retry before lesson 2 |
| 3 | [CS276](https://web.stanford.edu/class/cs276/) | Retrieval assignments | Archived 2019 offering; parts behind Canvas | Page read |
| 3 | [BEIR](https://github.com/beir-cellar/beir), [ir_datasets](https://ir-datasets.com/) | Retrieval evaluation labs | BEIR Apache-2.0; each dataset has its own terms | Page read |
| 3 | [D2L](https://d2l.ai/), [HF LLM](https://huggingface.co/learn/llm-course/chapter1/1), [HF Agents](https://huggingface.co/learn/agents-course/unit0/introduction), [HF Context](https://huggingface.co/learn/context-course/unit0/introduction) | AI core | Open. LLM course Apache-2.0; D2L licence and the other two not confirmed | Page read |
| Not used | [CS229](https://cs229.stanford.edu/) | ML | "Only shared with Stanford University affiliates" | Use D2L instead |

For this lesson's objective: anchor, RDF Schema 1.1 with the RDF 1.1 Primer; alternative representation,
the openHPI lectures; lab, the project's own Python exercise; assessment, the project's own questions. Keet's
textbook is the candidate for an outside set of exercises, once its licence is confirmed.

Standards watch: RDF 1.2 Concepts is a Candidate Recommendation Draft (2026-11-16) and adds triple terms in
object position. RDF 1.1 remains the Recommendation, so the lesson says "In RDF 1.1".

Optional listening and venues, found by search and not reviewed: the Knowledge Graph Insights and Catalog &
Cocktails podcasts; ESSIR (European Summer School on Information Retrieval). No certification was found that
would count as evidence of competence here; finishing a course is not evidence either.

Graph-assisted RAG, for a later lesson, search summaries only: [Han et al.](https://arxiv.org/abs/2502.11371)
report that plain and graph RAG each win on different tasks. [Xiang et al.](https://arxiv.org/abs/2506.05690)
start from cases where graph RAG does worse. Do not teach "graphs improve RAG" as a general rule.

## Claims used in the lesson

| Claim | Support |
|---|---|
| A basic graph pattern is a set of triple patterns | SPARQL 1.1 Query §2 introduction, read |
| Triple structure and term positions | RDF 1.1 Primer §3.1 to 3.4, read |
| Subclass is transitive; instances propagate upwards | RDF Schema §3.4 and §2, read |
| Range yields a type conclusion | Entailment Regimes §1.2 example, read; RDF Semantics rules seen in summary only |
| Domain and range are not a rejection rule | RDF Schema §4 leaves use to the application. The notes say so and limit the claim to RDFS entailment |
| Stated-only matching misses inferred answers | Entailment Regimes §1 and §1.2, read |
| SHACL tests a data graph against shapes and reports | SHACL abstract, §1.4 and §1.5, read; the report section (3.6) by title and summary only |
| A report does not block data; validate stated data first | Author's reasoning from the rules above, labelled in the notes |
| Comparison with word search | Project-authored reasoning, labelled as such in the notes |

## Learning-science evidence

| Study | Design | Result | Limits for this project |
|---|---|---|---|
| [Donoghue & Hattie 2021](https://doi.org/10.3389/feduc.2021.581216) (partial text) | Meta-analysis, 242 studies, mostly undergraduates | Distributed practice d = 0.85, practice testing d = 0.74 | Mostly factual outcomes; not this learner or AuDHD adults |
| [Pan & Rickard 2018](https://doi.org/10.1037/bul0000151) (abstract) | Meta-analysis of transfer, 122 experiments, N = 10,382 | Testing aids transfer, d = 0.40 | After bias correction often no positive transfer without elaborated retrieval, similar responses or good initial performance |
| [Karpicke & Blunt 2011](https://doi.org/10.1126/science.1199327) (abstract) | Experiments on science texts | Retrieval beat concept mapping, also on inference questions | Has a published comment and reply. Supports rebuilding a map from memory over drawing it with the text open |
| [Abrami et al. 2015](https://doi.org/10.3102/0034654314551063) (abstract) | Meta-analysis, 341 effects | Critical-thinking teaching g = 0.30; dialogue and authentic problems helped | Very mixed results |
| [Melby-Lervåg et al. 2016](https://doi.org/10.1177/1745691616635612) (abstract) | Meta-analysis, 87 publications | No convincing far transfer from working-memory training | **Do not build generic "brain training".** Exercise the subject itself |
| [van Dongen et al. 2016](https://doi.org/10.1016/j.cub.2016.04.071) (abstract) | Three groups, 48-hour test | Exercise 4 hours after learning helped; exercise immediately after did not | One study, picture locations. Does not support walking while reviewing |
| [Oppezzo & Schwartz 2014](https://doi.org/10.1037/a0036577) (abstract) | Four experiments | Walking raised divergent idea scores for 81%, convergent for 23% | Idea generation, not recall. Suits analogy tasks more than fact review |

The two-day wait follows the value the grader already uses for code exercises (`orchestrator/grader.py`); ADR-0003 asks for a delayed item but names no number of days. None of these studies establishes two days as
the best interval.
