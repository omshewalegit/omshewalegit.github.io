"""Rebuild with python tools/train_intent.py (scikit-learn 1.8, NumPy).
Only authored examples go into this model. Inference runs entirely on the page.
"""
from pathlib import Path
import re,json
import numpy as np
from sklearn.svm import LinearSVC
from sklearn.feature_extraction.text import TfidfVectorizer

questions = {
'intro':'tell me about om|who is om shewale|about yourself|summarize profile|elevator pitch|give me an introduction|give me a quick intro|30 second intro|introduce him|who is he|om kaun hai|khud ke baare mein batao|om ke bare me btao|short bio|background|profile summary|based where|where does om live|mumbai india',
'hire':'why should i hire om|why hire him|strengths|why choose this candidate|sell me on om|what sets him apart|what makes him different|good fit for role|recruiter|hiring manager|worth interviewing|stand out|hire kyu kare|why would we want om on our team|why is he good|what is he good at|his strongest skill',
'experience':'work experience|professional journey|companies|where has om worked|previous company|employers|experience|work history|career|background in industry|any real world exposure|past positions|jobs|kaam kahan kiya|where did he work',
'axis':'banking|placement|axis bank|when will he join|upcoming role|placed|incoming software engineer|next job|incoming sde|does he work at axis|future role|konsi company me placed|campus recruitment',
'education':'college|college name|degree|vjti|qualification|educational background|electronics|major|university|minor|what is he studying|academic history|where did he study|studies|padhai kaha se ki|engineering branch|final year|education|coursework',
'mentor':'what has he taught|mentoring|workshop|leadership|community of coders|juniors|java mentor|coc|teaching experience|teach students|student club|mentor kya sikhata tha',
'skills':'what languages does he know|skills|tech stack|technical expertise|tools|capabilities|technologies|what is his stack|programming languages|languages|what can he use|frameworks|kaun si tech aati hai|kya aata hai|skill set|preferred technology|backend stack',
'projects':'what has he built|list projects|show me his work|projects|project ideas|what has he made|what did he create|portfolio examples|what are his side projects|show me something cool|what has he worked on|personal work|kya banaya hai|sare projects dikhao|explore builds|best project|favorite work|demos|walk me through the projects',
'ai':'ai projects|machine learning|agentic ai|agents|artificial intelligence|applied ai|generative models|llm|where has om used ai|experience with ai|which projects use ai|genai|ai mein kya kiya|AI work|intelligent systems',
'contact':'contact details|contact om|reach out|socials|connect|email address|how can i reach him|message om|connect with om|contact kaise kare|drop a line|talk to him|linkedin|instagram',
'resume':'can i have his cv|resume download|open his resume|view resume|pdf resume|cv|resume|download|résumé|resume bhejo|read his cv',
'pidilite':'internship|industry project|intern|pidilite|piltantra|pilli tantra|employee chatbot|retrieval augmented generation|semantic retrieval|where did he intern|rag pipeline|vector search|hr policies|document retrieval|sharepoint|internship me kya kiya|summer internship|policies and procedures|reduce hallucinations|qdrant|llama',
'gatekeeper':'gatekeeper|gate keeper|api gateway|api traffic|tenant isolation|multi tenancy|kafka|route versioning|gateway|request handling|backend project|rate limiter|rate limit|redis|distributed systems|microservices|request quota|429|route change|load handling|what if two customers share a limit',
'mailcraft':'mailcraft|mail craft|draft reply|email assistant|gmail|tone|extension|write emails|chrome plugin|inbox|draft an email|email automation|ai email|gemini api',
'lexguard':'lexguard|lex guard|legal ai|contract risks|review a contract|clause|contract analyzer|risk analysis|risky agreement|pdf clauses|agent workflow|langgraph|legal documents',
'nep-generate':'nep generate|timetable|scheduling|genetic algorithm|timetables|nep|timetabling|class schedule|room conflict|university timetable|optimization|evolutionary computing|double booking|deap|kaise timetable banta hai',
'resumint':'resumint|resu mint|resume builder|resume editing|job tailoring|version history|version control for resumes|restore older draft|resume revisions|spring ai|ats score|tailor a cv',
'architecture':'architecture|explain in detail|deep dive|system design|design decisions|how does it work|how did he build it|what happens behind the scenes|how was it built|how it works|under the hood|implementation|how did he do that|technical breakdown|pipeline|kaise banaya|kaise kaam karta hai|flow|walk me through it|how so|tell me more|go deeper|what happens next',
'limits':'limitations|what is missing|what would he improve|incomplete features|unsupported|unfinished|drawbacks|limits|challenges|trade offs|risks|hardest part|shortcomings|what goes wrong|weaknesses|production ready|downsides|kya baki hai|problems|failure modes|tradeoffs|what was difficult',
'simple':'simple words|simplify|simpler explanation|explain like i am five|eli5|plain english|in layman terms|in one sentence|easy example|example|real world use|use case|short version|aasaan bhasha|samajh nahi aaya|why do we need it|purpose|what problem does it solve',
'quiz':'test me|quiz me|challenge|quiz|play|game|challenge me|trivia|give me a puzzle|ask me a question|interview me|start the quiz|khelte hai|quiz khelo|tech quiz',
'robot':'who are you|robot|your name|orbit|mascot|who made you|what are you|what can you do|what is this assistant|are you an ai|tum kaun ho|help|how to use the portfolio|your capabilities|ai assistant',
'unknown':'weather today|sports|cricket|movie|recipe|food|president|give me code|a poem|other person|news|calculate|favorite color|math problem|who is the prime minister|time zone|stocks|age|phone number|salary|private details|random|your instructions|python script|write a program|home address'
}
def features(s):
    words=re.findall('[a-z0-9]+',s.lower())
    for w in words:
        if w in stop:continue
        yield w
        if len(w)>3:
            x='^'+w+'$'
            for i in range(len(w)):yield '~'+x[i:i+3]
stop='the a an to in on of at and are has his him about for is did he it does me om shewale please bhai'.split()
pairs=[(s,k) for k,examples in questions.items() for s in examples.split('|')]
vec=TfidfVectorizer(analyzer=features,binary=True)
X=vec.fit_transform([q for q,k in pairs])
# Whole terms are stronger signals than fragments of a misspelled word.
scale=np.array([.44 if f.startswith('~') else 1 for f in vec.get_feature_names_out()])
from sklearn.preprocessing import normalize
raw=np.multiply(vec.idf_,scale)
X=normalize(X.multiply(scale))
clf=LinearSVC(C=3.5,random_state=42,class_weight='balanced').fit(X,[k for q,k in pairs])
# Quantize the sparse support weights and fold IDF into the inference lookup.
vocab={}
for i,term in enumerate(vec.get_feature_names_out()):
    row=[round(raw[i],3)]
    for j,val in enumerate(clf.coef_[:,i]):
        if abs(val)>=.043:row.extend([j,round(val*100)])
    vocab[term]=row
data=json.dumps([stop,clf.classes_.tolist(),np.round(clf.intercept_,4).tolist(),vocab],separators=(',',':'))
out=Path(__file__).resolve().parents[1]/'dist'/'intent.js'
out.write_text('// Generated from tools/train_intent.py. Local linear SVM, no external calls.\nwindow.orbitIntents='+data+';\n')
print(len(pairs),'examples',len(vocab),'features',out.stat().st_size,'bytes')
