import { SUBJECTS as legacySubjects, SUBJECT_ORDER as legacyOrder, SKILLS as legacySkills } from './catalog.js';
import { normalizeClass } from './classes.js';
const topics = {
  1: { mathematics:['Counting and numbers','Addition and subtraction','Shapes and patterns','Measurement'], english:['Letters and sounds','Simple words','Reading short sentences','Speaking and writing'], evs:['My family and home','Plants and animals','Health and hygiene','Our surroundings'] },
  2: { mathematics:['Place value','Addition and subtraction','Early multiplication','Money and time'], english:['Reading short stories','Vocabulary','Simple grammar','Sentence writing'], evs:['Food and water','Animals and habitats','Our neighbourhood','Safety and hygiene'] },
  3: { mathematics:['Numbers and operations','Multiplication and division','Fractions','Measurement and shapes'], english:['Reading comprehension','Nouns and verbs','Vocabulary','Paragraph writing'], evs:['Plants and animals','Water and weather','Community and transport','Health and environment'] },
  4: { mathematics:['Large numbers','Multiplication and division','Fractions and decimals','Geometry and measurement'], english:['Reading comprehension','Grammar and punctuation','Vocabulary','Creative writing'], evs:['Living things','Food and digestion','Natural resources','Maps and communities'] },
  5: { mathematics:['Number operations','Fractions and decimals','Perimeter and area','Data handling'], english:['Reading comprehension','Grammar','Vocabulary','Letter and story writing'], evs:['Human body and health','Plants and ecosystems','Earth and resources','Community and citizenship'] },
  6: { mathematics:['Numbers and patterns','Whole numbers and integers','Fractions and decimals','Basic geometry and data'], english:['Reading comprehension','Grammar','Vocabulary','Writing skills'], science:['Living organisms','Materials and separation','Motion and measurement','Light and electricity'], 'social-studies':['Early societies','Earth and maps','Community and governance','Diversity and culture'] },
  7: { mathematics:['Integers and rational numbers','Fractions and decimals','Algebra and equations','Geometry and data'], english:['Reading comprehension','Grammar','Literary texts','Writing skills'], science:['Nutrition and respiration','Heat and matter','Motion and time','Light and electricity'], 'social-studies':['Medieval history','Environment and resources','Government and equality','Markets and society'] },
  8: { mathematics:['Rational numbers','Linear equations','Exponents and algebra','Mensuration and data'], english:['Reading comprehension','Grammar','Literary texts','Formal and creative writing'], science:['Cells and reproduction','Materials and combustion','Force and pressure','Sound and light'], 'social-studies':['Modern history','Resources and agriculture','Constitution and rights','Public institutions'] },
  9: { mathematics:['Number systems','Polynomials and linear equations','Coordinate geometry','Geometry and statistics'], english:['Reading comprehension','Grammar','Literature','Writing skills'], science:['Matter and atoms','Cells and tissues','Motion and forces','Energy and sound'], 'social-studies':['Modern world history','Physical geography','Democracy and institutions','Economics and livelihoods'] },
};
const names={mathematics:'Mathematics',english:'English',evs:'Environmental Studies',science:'Science','social-studies':'Social Studies'};
const abbreviations={mathematics:'Math',english:'English',evs:'EVS',science:'Science','social-studies':'SST'};
const catalog = Object.fromEntries(Object.entries(topics).map(([grade,subjects])=>{
 const order=Object.keys(subjects);
 const entries=Object.fromEntries(order.map(slug=>[slug,{name:names[slug],short:abbreviations[slug],slug,chapters:subjects[slug].map((title,i)=>({id:`class-${grade}-${slug}-${String(i+1).padStart(2,'0')}`,title,section:'Starter learning topics',group:'',target:90}))}]));
 const skills=order.flatMap(slug=>subjects[slug].map((name,i)=>({id:`class-${grade}-skill-${slug}-${i+1}`,subject:names[slug],name,target:90})));
 return [grade,{subjects:entries,order,skills,grade,provisional:true}];
}));
const legacy={subjects:legacySubjects,order:legacyOrder,skills:legacySkills,grade:'10',provisional:false};
// Unclassified legacy accounts retain their existing view until a class is selected.
export function getClassCatalog(value){const grade=normalizeClass(value);return catalog[grade]||legacy;}
