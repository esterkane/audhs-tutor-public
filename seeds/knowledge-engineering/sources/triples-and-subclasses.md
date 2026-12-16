---
title: "Triples, subclasses and what a query can infer — study notes"
source_type: doc
trust_tier: 2
course: "Knowledge representation (seed)"
section: "Triples and inference"
publication_date: 2026-12-13
---

## A statement is a triple {skill: kr-triples-inference}

RDF, the W3C data model for graphs, stores every statement as a triple: subject, predicate, object. "Violin 1 was made by Ana" becomes (violin1, madeBy, ana). The subject is the thing described, the predicate names the relationship, and the object is the value or the other thing. Because the object of one triple can be the subject of another, a set of triples forms a graph. In RDF 1.1, names called IRIs can appear in all three positions, plain values called literals can appear only as the object, and unnamed nodes can appear as subject or object. These notes use short names instead of full IRIs. Source: W3C RDF 1.1 Primer, sections 3.1 to 3.4, https://www.w3.org/TR/rdf11-primer/

## Types and subclasses add meaning {skill: kr-triples-inference}

A type triple puts an individual into a class: (violin1, type, Violin). A subclass triple connects two classes: (Violin, subClassOf, StringInstrument). RDF Schema gives subClassOf two consequences. First, every instance of the subclass is also an instance of the superclass. Second, subClassOf is transitive: if Violin is a subclass of StringInstrument and StringInstrument is a subclass of Instrument, then Violin is a subclass of Instrument. Together they let a system derive (violin1, type, Instrument) although nobody wrote that triple. The conclusion goes up, from the subclass (narrower) to the superclass (wider), and never down: knowing that something is an Instrument does not tell you that it is a Violin. Source: W3C RDF Schema 1.1, sections 2 and 3.4, https://www.w3.org/TR/rdf-schema/

## Stated and inferred answers differ {skill: kr-triples-inference}

A SPARQL triple pattern is a triple that may have variables in some positions, such as (?x, type, Instrument). One or more triple patterns together form a basic graph pattern. Plain pattern matching, which the W3C calls simple entailment, compares the pattern with stated triples only. On the graph above it returns nothing for Instrument. A system that applies RDFS entailment also uses the subclass statements and returns violin1. Entailment means: what follows from the stated triples under a fixed set of rules. The query text is the same; the difference is which triples the system is allowed to use. So an empty result can mean that the fact was never stated and does not follow, or that inference was not applied. It does not prove that the fact is false: a missing triple is missing information. A query can also follow the subclass links itself, using a property path that takes one type step and then zero or more subClassOf steps. Sources: W3C SPARQL 1.1 Query Language, sections 2 and 9, https://www.w3.org/TR/sparql11-query/ and SPARQL 1.1 Entailment Regimes, section 1, https://www.w3.org/TR/sparql11-entailment/

## Domain and range describe, shapes check {skill: kr-triples-inference}

RDF Schema can state that the subjects of a property belong to a class (domain) and that its objects belong to a class (range). Suppose madeBy has range Person and the graph contains (violin1, madeBy, workshop7). Under RDFS entailment the result is an extra conclusion, (workshop7, type, Person). The triple is not rejected. A domain works the same way for the subject: if madeBy has domain Product, the extra conclusion is (violin1, type, Product). RDF Schema leaves open how an application uses this information, and some tools use it to look for likely errors. If you want a defined check with a pass or a list of violations, use a validation language such as SHACL: it tests a data graph against a shapes graph and produces a validation report. The report does not block anything by itself: the application must refuse or flag data whose report has violations. Run this check on the stated data, because inference that runs first can add the very type you want to check for. That last advice follows from the two rules above and is the author's, not a quotation. Sources: W3C RDF Schema 1.1, sections 3.1, 3.2 and 4, and W3C SHACL, sections 1.4, 1.5 and 3.6, https://www.w3.org/TR/shacl/

## Three everyday comparisons {skill: kr-triples-inference}

**Boxes inside boxes: types and subclasses.** A violin lies in a box labelled Violin. That box is inside a box labelled StringInstrument, and that one is inside a box labelled Instrument. So the violin is also inside the Instrument box, although nobody put a label on the violin itself. The other way round does not work: "it is somewhere in the Instrument box" does not tell you which small box it is in. Where the comparison stops: a real object lies in one box, but in a graph one thing can have several types at once.

**Two librarians: stated and inferred answers.** The first librarian reads only what is written on the index cards. The second one also uses a card that says "every violin is a string instrument", together with a fixed rule: whatever is in the narrower group is also in the wider group. You ask both the same question and get different answers. Where the comparison stops: a person may guess, but a system that infers uses only its fixed rules.

**Badge printer and door check: range and validation.** A range statement is like a badge printer. Whoever is entered as the maker gets a Person badge, even a workshop. A validation language such as SHACL is like a check at the door that writes down who does not meet the rules. Where the comparison stops: the report alone keeps nobody out; someone must act on it.

These comparisons are the author's, not quotations from a standard.

## How this relates to word search {skill: kr-triples-inference}

A plain word search for "instrument" finds text that contains that word. A record that says only "violin" is missed unless something connects the two words. Subclass inference makes that connection from a modelled statement, so you can inspect why violin1 was returned: the chain Violin, StringInstrument, Instrument is the explanation. The cost is that someone must state and maintain the hierarchy, and a wrong subclass statement produces wrong answers just as systematically. Neither method replaces the other. This comparison is the author's explanation, not a quotation from a standard.
