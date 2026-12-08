# Acceptance run: 03-career-research

2026-12-08T20:29:06.276Z | model: gemini-3.5-flash-lite

## Frontend role

Expected: Frontend-specific roadmap. HTTP 200; got 200.

Request: POST /career/analyze

````text
{
  "targetRole": "Frontend Developer",
  "currentSkills": [
    "JavaScript",
    "React"
  ],
  "experienceLevel": "Fresher",
  "location": "India"
}
````

Response:

````text
### 1. Current market requirements
Recent analysis of entry-level Frontend Developer job openings across India indicates that core technical expectations center on JavaScript (ES6+), modern React.js, HTML5, and CSS3. Beyond basic framework knowledge, employers increasingly expect familiarity with component styling systems (such as Tailwind CSS), version control via Git/GitHub, and REST API integration. Furthermore, postings emphasize proof of capability through public code repositories (GitHub) and live-deployed web portfolios rather than certifications alone, with expected fresher salary bands ranging from ₹3.5 LPA to ₹8.0 LPA across startups, product companies, and IT services. This is a small sample of search results and not the whole market.

### 2. Existing strengths
- **JavaScript**: Familiarity with core programming syntax and logic, providing a foundation for asynchronous programming, DOM manipulation, and modern ES6+ features.
- **React**: Practical capability in building component-based user interfaces, managing component state, and handling props within single-page applications.

### 3. Skill gaps and priorities
- **High Priority**: 
  - Git and GitHub workflows (branching, merging, pull requests, and deployment hosting)
  - Responsive design principles and utility-first CSS frameworks (Tailwind CSS)
  - State management and consuming REST APIs in React
- **Medium Priority**: 
  - TypeScript integration with React
  - Basic web performance tuning, semantic HTML, and accessibility (a11y)
- **Low Priority**: 
  - Advanced meta-frameworks (Next.js) and frontend testing tools (Jest, React Testing Library)

### 4. Learning roadmap
- **Week 1: Version Control, Deployment, and Advanced CSS Styling**
  - *Goal*: Master Git/GitHub for code management and deploy static projects live, while building production-ready responsive UIs using Tailwind CSS.
- **Week 2: API Integration, State Management, and Data Handling**
  - *Goal*: Learn how to fetch data from remote REST APIs using `fetch` or Axios, manage asynchronous loading/error states in React, and implement client-side routing.
- **Week 3: TypeScript Basics in React Context**
  - *Goal*: Understand TypeScript primitive types, interfaces, and component prop typing to write safer, scalable React code.
- **Week 4: Portfolio Polish and Interview Preparation**
  - *Goal*: Combine all learned elements into a polished, production-deployed portfolio project hosted on GitHub with a comprehensive README, and practice technical interview communication.

### 5. Project recommendations
- **Project 1: Real-time Weather & Location Dashboard**
  - *Description*: Build a React application that integrates with a public weather API. Features must include live search, error handling for invalid cities, responsive Tailwind layout, and clean state management for hourly/weekly forecasts.
- **Project 2: E-Commerce Product Catalog with Cart Management**
  - *Description*: Develop a multi-page e-commerce interface featuring product filtering, sorting, a functional shopping cart using local storage or React Context, and fully typed TypeScript components. Deploy the final build live on Vercel or Netlify.

### 6. Sources
- [Studojo - Front-End Developer Jobs for Freshers in India: 661 Listings 2026](https://studojo.com/reports/frontend-developer-jobs-for-freshers-india-2026)
- [DevHives - Skills Required for Frontend Developer Fresher in 2026](https://devhives.in/blog/study-tips/skills-required-front-end-developer-fresher-india-10-week)
- [MyInternships - Frontend Developer Fresher Jobs in India 2026](https://myinternships.in/fresher-jobs/frontend-developer-fresher-jobs)
- [Glassdoor - 172 Frontend Developer Fresher Jobs in India](https://www.glassdoor.co.in/Job/india-frontend-developer-fresher-jobs-SRCH_IL.0,5_IN115_KO6,32.htm)
- [EventBeep - Frontend Developer Salary in India 2026](https://www.eventbeep.com/en/career-guides/frontend-developer-salary-in-india)
- [Placement Officer - Data Eminence Hiring Frontend Developer (India) 2026](https://www.placement-officer.com/2026/09/data-eminence-hiring-frontend-developer.html)
````

Tool log:

````text
[tool call]   tavily_search {"query":"Frontend Developer fresher jobs India skills 2026"}
[tool result] tavily_search {"query":"Frontend Developer fresher jobs India skills 2026","follow_up_questions":null,"answer":null,"images":[],"results":[{"url":"https://studojo.com/reports/frontend-developer-jobs-for-freshers-india-2026","title":"Front-End Developer Jobs for Freshers in India: 661 Listings 2026 | Studojo","sco...
[tool call]   tavily_search {"query":"frontend developer fresher requirements india 2026 hiring"}
[tool result] tavily_search {"query":"frontend developer fresher requirements india 2026 hiring","follow_up_questions":null,"answer":null,"images":[],"results":[{"url":"https://studojo.com/reports/frontend-developer-jobs-for-freshers-india-2026","title":"Front-End Developer Jobs for Freshers in India: 661 Listings 2026 | Studo...
````

## Backend role

Expected: Backend-specific roadmap. HTTP 200; got 200.

Request: POST /career/analyze

````text
{
  "targetRole": "Backend Developer",
  "currentSkills": [
    "JavaScript",
    "Node.js",
    "Express",
    "MongoDB"
  ],
  "experienceLevel": "Fresher",
  "location": "India"
}
````

Response:

````text
### 1. Current market requirements
Recent job postings for fresher and junior Backend Developer roles in India (spanning Node.js, MERN stack, and general backend positions across hubs like Delhi NCR, Bangalore, Pune, and remote/startup markets) emphasize a core set of competencies. Employers look for proficiency in JavaScript (ES6+), Node.js, and Express.js, combined with a working knowledge of databases—frequently MongoDB alongside relational databases like MySQL or PostgreSQL. 

Essential day-to-day expectations for freshers include building and integrating secure RESTful APIs, utilizing Git and GitHub for version control and project collaboration, writing clean and maintainable code, and handling basic debugging and error management. Additionally, familiarity with TypeScript, containerization tools like Docker, and automated testing (such as Jest) are increasingly valued as differentiating "good-to-have" skills for modern production-grade backend codebases. This is a small sample of search results and not the whole market.

### 2. Existing strengths
Based on your profile, you possess strong foundational alignment with current entry-level requirements in the Indian tech market:
- **JavaScript (ES6+):** Directly matches the core language requirement for Node.js backend roles.
- **Node.js & Express:** Fulfills the primary server-side runtime and web framework stack specified across numerous entry-level Node.js and MERN job descriptions.
- **MongoDB:** Aligns with the NoSQL database requirements heavily featured in startup and web development fresher roles.

### 3. Skill gaps and priorities
- **High Priority:** 
  - Git & GitHub workflows (branching, pull requests, collaborative version control, which are absolute prerequisites in every listing).
  - Relational Database fundamentals (SQL / PostgreSQL or MySQL), as many employers look for database versatility beyond MongoDB.
- **Medium Priority:** 
  - TypeScript (increasingly standard for modern enterprise and scale-up Node.js applications).
  - API Security & Authentication (JWT, hashing with bcrypt, input validation, and rate limiting).
- **Low Priority:** 
  - Containerization (Docker) and basic unit testing (Jest/Supertest) — important for differentiation, but secondary to getting core API and database logic right.

### 4. Learning roadmap
* **Week 1: Version Control & Collaborative Git Workflows**
  - Master Git commands (`clone`, `branch`, `checkout`, `merge`, `rebase`, `stash`).
  - Set up structured GitHub repositories with proper `.gitignore`, README documentation, and conventional commit messages.
  - Practice handling merge conflicts and setting up collaborative pull request workflows.
* **Week 2: Relational Databases & SQL Integration**
  - Learn relational database concepts (tables, primary/foreign keys, normalization, joins).
  - Install and use PostgreSQL or MySQL locally.
  - Connect a Node.js/Express application to a relational database using an ORM/query builder like Prisma or Sequelize.
* **Week 3: TypeScript & Advanced Express Patterns**
  - Transition your Express knowledge to TypeScript (`ts-node`, type definitions for Express, interfaces for request/response payloads).
  - Implement robust backend middleware for error handling, request validation (e.g., using Zod or Joi), and authentication (JWT-based auth flow).
* **Week 4: Production Readiness, Testing & Deployment**
  - Write basic unit and integration tests for your Express endpoints using Jest and Supertest.
  - Implement environment variable management (`dotenv`) and basic security headers (Helmet, CORS configuration).
  - Deploy a full backend service with database integration to a cloud host (such as Render, Railway, or Fly.io).

### 5. Project recommendations
1. **E-Commerce RESTful API with Role-Based Access Control (RBAC):** Build a backend service using Node.js, Express, TypeScript, and MongoDB. Implement user authentication (JWT), role management (Admin vs. Customer), product catalog filtering, pagination, and order processing workflows. Connect it with input validation (Zod) and structured error-handling middleware.
2. **Task & Project Management Backend with PostgreSQL:** Build an API mimicking a mini-Jira or Trello backend using Node.js, Express, and PostgreSQL (via Prisma ORM). Features should include relational joins between Users, Workspaces, Projects, and Tasks, along with status updates and comments. Push the code to GitHub following professional commit standards and deploy it live.

### 6. Sources
- [Switchly - Backend Engineer Jobs for Freshers in India 2026](https://www.switchly.in/backend-engineer-jobs-for-freshers-india)
- [Glassdoor - 329 Backend Developer Fresher Jobs in India](https://www.glassdoor.com/Job/backend-developer-fresher-jobs-SRCH_IN115_KO0,25.htm)
- [Placementindia - 100+ Backend Developer Fresher Jobs](https://www.placementindia.com/job-search/backend-developer-fresher-jobs.htm)
- [Glassdoor India - Backend Developer Fresher Jobs](https://www.glassdoor.co.in/Job/india-backend-developer-fresher-jobs-in-india-jobs-SRCH_IL.0,5_IN115_KO6,45.htm)
- [Jobion - Backend Developer Fresher Career Guide India 2026](https://jobion.in/career-guide/backend-developer-fresher)
- [Switchly - Node.js Developer Jobs in India](https://www.switchly.in/node-js-developer-jobs-india)
- [Glassdoor India - Node.js Backend Developer Fresher Jobs](https://www.glassdoor.co.in/Job/india-node-js-backend-developer-for-fresher-jobs-SRCH_IL.0,5_KO6,43.htm)
- [JobLeads - Junior Backend Developer (Node.js) India](https://www.jobleads.com/in/job/junior-backend-developer-node-js--india--ed78a9858262f9f81929257244d20f0bf)
- [Placementindia - 100+ Node.js Developer Fresher Jobs](https://www.placementindia.com/job-search/node-js-developer-fresher-jobs.htm)
- [Glassdoor India - Node.js Backend Developer Fresher Jobs (Search Results)](https://www.glassdoor.co.in/Job/node-js-backend-developer-fresher-jobs-jobs-SRCH_KO0,38.htm)
````

Tool log:

````text
[tool call]   tavily_search {"query":"backend developer fresher jobs requirements India"}
[tool result] tavily_search {"query":"backend developer fresher jobs requirements India","follow_up_questions":null,"answer":null,"images":[],"results":[{"url":"https://www.switchly.in/backend-engineer-jobs-for-freshers-india","title":"Backend Engineer Jobs for Freshers in India 2026 | Switchly","score":0.8037906,"content":"# ...
[tool call]   tavily_search {"query":"Node.js backend developer fresher requirements India skills"}
[tool result] tavily_search {"query":"Node.js backend developer fresher requirements India skills","follow_up_questions":null,"answer":null,"images":[],"results":[{"url":"https://www.switchly.in/node-js-developer-jobs-india","title":"Node.js Developer Jobs in India 2026 — Hiring Now, Remote & Freshers | Switchly","score":0.819...
````

## AI Engineer, no skills

Expected: Beginner-friendly plan. HTTP 200; got 200.

Request: POST /career/analyze

````text
{
  "targetRole": "AI Engineer",
  "currentSkills": [],
  "experienceLevel": "Fresher",
  "location": "India"
}
````

Response:

````text
### 1. Current market requirements
Market research for entry-level AI Engineer positions in India shows a strong emphasis on Applied AI and Generative AI application development rather than purely academic machine learning research. Key technical requirements include strong proficiency in Python, working knowledge of foundational Large Language Model (LLM) APIs (OpenAI, Anthropic, Gemini), and hands-on familiarity with orchestration frameworks like LangChain, LlamaIndex, or CrewAI. Job listings also frequently demand experience with Retrieval-Augmented Generation (RAG) pipelines, vector databases (Pinecone, ChromaDB, Qdrant), basic API development (FastAPI/REST), and MLOps/version control fundamentals (Git, Docker). This is a small sample of search results and not the whole market.

### 2. Existing strengths
- None listed (Fresher profile with no prior skills declared).

### 3. Skill gaps and priorities
- **High Priority:**
  - Python programming (syntax, data structures, asynchronous patterns, error handling)
  - LLM API integration and prompt engineering fundamentals
  - RAG architecture (chunking, embedding, vector search)
  - Vector databases (ChromaDB or Pinecone)
- **Medium Priority:**
  - AI orchestration frameworks (LangChain or LlamaIndex)
  - Backend API development with FastAPI
  - Version control and collaboration (Git & GitHub)
- **Low Priority:**
  - Containerization (Docker basics)
  - Advanced MLOps and experiment tracking (MLflow, Weights & Biases)

### 4. Learning roadmap
- **Week 1:** Python Programming Fundamentals & Git
  - *Observed focus:* Mastery of functional Python code, data structures, list comprehensions, error handling, and basic Git/GitHub commands for code management.
- **Week 2:** LLM Integration & Prompt Engineering
  - *Observed focus:* Understanding foundational model concepts, calling commercial LLM APIs (OpenAI/Gemini), designing systematic prompt templates, and managing API errors/rate limits.
- **Week 3:** RAG Systems & Vector Databases
  - *Observed focus:* Document parsing, text chunking strategies, embedding generation, connecting to vector databases (ChromaDB or Pinecone), and semantic search.
- **Week 4:** AI Orchestration & FastAPI Deployment
  - *Observed focus:* Building agentic workflows or chains using LangChain/LlamaIndex, wrapping the AI logic inside a lightweight REST API using FastAPI, and preparing a deployable repository.

### 5. Project recommendations
- **Project 1: Local Knowledge-Base Q&A Assistant (RAG Pipeline)**
  - *Description:* Build a Python application that ingests a folder of PDF documents, chunks and embeds the text, stores vectors in ChromaDB, and uses an LLM API to answer user queries with precise source citations. This directly addresses foundational hiring criteria for applied AI roles.
- **Project 2: FastAPI-powered AI Agent Workflow**
  - *Description:* Create a micro-service using FastAPI that exposes endpoints for a multi-step LLM task (e.g., an automated content research and summarization pipeline using LangChain). Wrap the service in a clean GitHub repository with a detailed README documenting usage and setup.

### 6. Sources
- https://www.glassdoor.co.in/Job/india-entry-level-ai-engineer-jobs-SRCH_IL.0,5_IN115_KO6,29.htm
- https://www.foundit.in/job/ai-engineer-fresher-entry-level-keywords-studios-pune-55968728
- https://in.linkedin.com/jobs/view/ai-engineer-entry-level-at-vaia-4275929478
- https://myinternships.in/it-jobs/applied-ai-engineer-jobs-in-india
- https://aiexpertsreview.com/ai-engineer-job-in-india-salary-requirements-career-path
- https://www.kaam.work/blog/do-you-need-a-computer-science-degree-to-get-hired-for-ai-roles-in-india
- https://aiiispune.org/blogs/how-ai-engineers-are-hired-india-2026
````

Tool log:

````text
[tool call]   tavily_search {"query":"AI Engineer entry level jobs skills India"}
[tool result] tavily_search {"query":"AI Engineer entry level jobs skills India","follow_up_questions":null,"answer":null,"images":[],"results":[{"url":"https://www.glassdoor.co.in/Job/india-entry-level-ai-engineer-jobs-SRCH_IL.0,5_IN115_KO6,29.htm","title":"268 entry level ai engineer jobs in India, December 2026 | Glassdoor"...
[tool call]   tavily_search {"query":"junior AI engineer requirements hiring India 2026"}
[tool result] tavily_search {"query":"junior AI engineer requirements hiring India 2026","follow_up_questions":null,"answer":null,"images":[],"results":[{"url":"https://www.youtube.com/watch?v=GyC1nWm_GYQ","title":"Junior AI Engineer Hiring 2026 🚨 | Freshers 0-1 Year | Up to 6 LPA | Pune | MHTECHIN Technologies","score":0.753...
````

## Different location

Expected: Germany-relevant research. HTTP 200; got 200.

Request: POST /career/analyze

````text
{
  "targetRole": "Backend Developer",
  "currentSkills": [
    "Node.js"
  ],
  "experienceLevel": "Fresher",
  "location": "Germany"
}
````

Response:

````text
### 1. Current market requirements
Search findings for entry-level Backend Developer positions in Germany indicate a strong emphasis on modern JavaScript ecosystems, specifically moving beyond plain JavaScript to **TypeScript** and **Node.js frameworks** like NestJS or Express. Common requirements across German tech companies and remote setups include building and consuming **REST APIs**, managing relational databases with **SQL/PostgreSQL**, understanding basic **Git version control**, and utilizing containerization tools like **Docker**. While international tech hubs in Germany often use English as their primary language, local enterprises and medium-sized firms frequently request German language proficiency (ranging from B1 to C1). This is a small sample of search results and not the whole market.

### 2. Existing strengths
- **Node.js:** Foundational understanding of asynchronous server-side execution, npm packages, and basic script handling.

### 3. Skill gaps and priorities
- **High Priority:** TypeScript, Relational Databases (PostgreSQL / SQL), RESTful API design.
- **Medium Priority:** Node.js Frameworks (Express or NestJS), Version Control (Git/GitHub workflows), Basic Unit/Integration Testing.
- **Low Priority:** Containerization (Docker), Cloud deployment basics, German language acquisition (if targeting local non-international firms).

### 4. Learning roadmap
- **Week 1: TypeScript Fundamentals & Advanced JavaScript**
  - *Goal:* Transition from plain JavaScript to strict-typed TypeScript.
  - *Action items:* Learn types, interfaces, generics, type guards, and compile-time checking. Set up a local development environment using `tsconfig.json` and `ts-node`.
- **Week 2: Backend Architecture & Express/NestJS**
  - *Goal:* Build structured server applications rather than basic scripts.
  - *Action items:* Master Express.js (routing, middleware, error handling) or introduce yourself to NestJS (modules, controllers, services). Implement robust routing and input validation (using libraries like Zod or Joi).
- **Week 3: Relational Databases & SQL with PostgreSQL**
  - *Goal:* Connect backend applications to persistent data storage.
  - *Action items:* Learn fundamental SQL (joins, queries, indexing). Integrate PostgreSQL into a Node.js project using a query builder or ORM (such as Prisma or TypeORM).
- **Week 4: API Security, Testing, and Git Workflow**
  - *Goal:* Prepare codebases to meet entry-level professional standards.
  - *Action items:* Implement JWT authentication and environment variable security (`dotenv`). Write basic unit tests using Jest. Practice professional Git workflows (branching, pull requests, descriptive commit messages).

### 5. Project recommendations
1. **Secure REST API with PostgreSQL & TypeScript:** Build a complete CRUD API (e.g., an inventory or task-management system) using Node.js, TypeScript, and Express/NestJS, backed by a PostgreSQL database with Prisma ORM. Include input validation (Zod) and JWT authentication.
2. **Automated Testing & Error Handling Service:** Take an existing API project, implement centralized error-handling middleware, and write unit and integration tests using Jest and Supertest to verify endpoint responses and database integration.

### 6. Sources
- [IndieKidz GmbH – Mandatory Internship Backend/Full-Stack Developer, NodeJS, TypeScript (Remote Germany)](https://www.remoterocketship.com/company/indiekidz-gmbh-eu/jobs/mandatory-internship-agentic-backend-full-stack-developer-nodejs-typescript-ai-saas-germany-remote)
- [Zero to One Search – Backend Developer, Node.js (Germany Remote)](https://www.remoterocketship.com/company/zerotoonesearch/jobs/backend-developer-node-js-germany-remote)
- [JobMetasearch – Node.js Developer Jobs in Germany Overview](https://jobmetasearch.ai/visa-sponsorship/backend-developer/nodejs/germany)
- [Uniblip – Junior Backend Developer Stack and Project Guidance](https://www.uniblip.com/early-career/7-junior-tech-jobs-in-germany-for-2026-salary-guide)
````

Tool log:

````text
[tool call]   tavily_search {"query":"backend developer entry level jobs germany requirements nodejs"}
[tool result] tavily_search {"query":"backend developer entry level jobs germany requirements nodejs","follow_up_questions":null,"answer":null,"images":[],"results":[{"url":"https://www.remoterocketship.com/company/indiekidz-gmbh-eu/jobs/mandatory-internship-agentic-backend-full-stack-developer-nodejs-typescript-ai-saas-german...
[tool call]   tavily_search {"query":"junior backend developer requirements germany tech stack"}
[tool result] tavily_search {"query":"junior backend developer requirements germany tech stack","follow_up_questions":null,"answer":null,"images":[],"results":[{"url":"https://www.remoterocketship.com/company/beyonnex-io/jobs/backend-developer-cdc-worldwide-remote","title":"Backend Developer – CDC at beyonnex.io","score":0.703...
````

## Search failure (simulated)

Expected: Clear error. HTTP 502; got 502.

Request: POST /career/analyze

````text
{
  "targetRole": "Backend Developer",
  "currentSkills": [
    "Node.js"
  ],
  "experienceLevel": "Fresher",
  "location": "India"
}
````

Response:

````text
{
  "error": "Web search returned no evidence, so current market requirements could not be researched."
}
````

Tool log:

````text
[tool call]   tavily_search {"query":"backend developer fresher jobs india skills requirements 2026"}
[tool result] tavily_search {"error":"Simulated outage"}
[tool call]   tavily_search {"query":"backend developer fresher job description india nodejs express sql"}
[tool result] tavily_search {"error":"Simulated outage"}
[tool call]   tavily_search {"query":"junior backend developer requirements india hiring trends"}
[tool result] tavily_search {"error":"Simulated outage"}
````

## Missing target role

Expected: HTTP 400. HTTP 400; got 400.

Request: POST /career/analyze

````text
{
  "currentSkills": [],
  "experienceLevel": "Fresher",
  "location": "India"
}
````

Response:

````text
{
  "error": "Invalid request",
  "details": [
    {
      "field": "targetRole",
      "message": "Invalid input: expected string, received undefined"
    }
  ]
}
````
