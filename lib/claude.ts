import Anthropic from '@anthropic-ai/sdk'
import type { TailorResult } from '@/types'

export const PRANAY_RESUME = `PRANAY JOSHI
pranayj675@gmail.com | +91-7678032469 | Mumbai, India | linkedin.com/in/pranay-joshi | github.com/pranay-joshi
Senior Data Engineer | Scala & Spark | Snowflake & Databricks | Kafka & Kinesis | AWS/GCP | Fintech & Banking

PROFESSIONAL SUMMARY
Results-driven Senior Data Engineer with 6+ years designing petabyte-scale ETL/ELT pipelines (batch & streaming) on AWS and GCP, processing 5–20 TB/day at 300M+ records. Delivered 55–65% throughput gains (batch SLA: 6 hrs → under 2 hrs), 40% fewer data incidents, and zero data loss across enterprise migrations. Core expertise: Scala, Spark/PySpark, Snowflake, Databricks, Kafka, Kinesis, Airflow, Python, SQL. Strong Fintech & Banking domain experience; adept at CI/CD, Agile SDLC, GDPR/HIPAA compliance, and cloud-native platform buildouts at scale.

PROFESSIONAL EXPERIENCE

Senior Data Engineer | Aug 2024 – Present
Capgemini Technology Services | Mumbai, India | Fintech Domain
- Architected fault-tolerant batch & streaming ETL/ELT pipelines on AWS (EMR, S3, Glue, Kinesis, Redshift) ingesting 5–20 TB/day at 300M+ records, maintaining 99.9% data quality SLA on a petabyte-scale warehouse.
- Optimised PySpark & Scala Spark jobs via partition pruning, broadcast joins, executor memory tuning & columnar storage — achieved 55–65% throughput gain, cutting batch SLA from 6 hrs to under 2 hrs on EMR clusters.
- Engineered Star Schema & SCD Type 2 data models powering self-service data products, reducing analyst query turnaround by 40%; built automated schema validation & dead-letter queuing, cutting data incidents by 40%.
- Built real-time Kinesis streaming pipeline (Kafka-compatible) processing millions of events/day at sub-second latency for fraud detection; integrated downstream Lambda alerting with 99.9% end-to-end accuracy.
- Implemented CI/CD pipelines (Git, Jenkins) with automated unit/integration testing & zero-downtime deploys — reduced deployment errors by 45%; enforced IAM, encryption, GDPR/regulatory audit logging.
- Award: Capgemini WOW Award (Jun 2025) — recognised for measurable throughput gains and high-impact engineering delivery.

Specialist Software Engineer – Big Data | Nov 2022 – Jul 2024
Société Générale | Bangalore, India | Banking Domain
- Led end-to-end ETL migration of 5+ TB mainframe data to Hadoop/Spark distributed data lake (HDFS, YARN, Hive), delivering zero data loss with full reconciliation across all production pipelines.
- Developed PySpark & Scala Spark transformation jobs with Airflow orchestration (Avro/Parquet), enabling near-real-time analytics for 200+ business users; optimised Presto/Hive queries for self-service consumption.
- Built reusable Python data profiling & validation framework with automated quality checks, reducing QA cycle time by 30% across 10+ production pipelines.

Data Engineer | Sep 2019 – Oct 2022
Infosys Limited | Pune, India
- Developed batch ETL/ELT pipelines using Spark, PySpark, Hive & SQL on Hadoop (HDFS, YARN, MapReduce), migrating RDBMS workloads to a data lake — improved query performance by 35%.
- Designed partitioned/bucketed Hive tables in Parquet with schema evolution support.

KEY PROJECT
Game Telemetry Data Platform | Feb – Mar 2026
Python · Scala Spark · Kafka · Kinesis · Airflow · Snowflake · Databricks
- Designed and built a streaming + batch telemetry platform ingesting billions of player events/day — end-to-end distributed system with schema evolution, Airflow orchestration, and a self-service analytics layer via Snowflake & Databricks.

TECHNICAL SKILLS
Languages: Scala, Python (Adv.), PySpark, SQL, Oracle
Big Data: Spark, PySpark, Scala Spark, Hive, Presto, HDFS
Streaming: Kafka, Kinesis, event-driven, sub-second latency
Cloud/AWS: EMR, S3, Glue, Athena, Redshift, Kinesis, Lambda
Snowflake/DB: Snowflake, Databricks, Delta Lake
Orchestration: Airflow, Step Functions, Glue WF, Oozie
Data Modelling: Star/Snowflake Schema, SCD Type 2, multi-dim. risk
IaC & DevOps: Terraform, CloudFormation, Jenkins, CI/CD, Agile
Governance: Schema validation, DLQ, GDPR, HIPAA, data lineage
Other: DynamoDB, MongoDB, Sqoop, MapReduce, IAM

EDUCATION & RECOGNITION
B.Sc. Computer Science – University of Mumbai 2016–2019
WOW Award – Capgemini (Jun 2025)`

export async function tailorResume(
  jobTitle: string,
  jobDescription: string,
  requiredSkills: string[],
  customResumeText?: string
): Promise<TailorResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  const resumeText = customResumeText || PRANAY_RESUME

  if (!apiKey) {
    return mockTailorResult(jobTitle, requiredSkills, resumeText)
  }

  const client = new Anthropic({ apiKey })

  const prompt = `You are an expert technical resume writer specializing in Data Engineering roles.

TASK: Tailor the following resume for the job below. Return a JSON object only.

JOB TITLE: ${jobTitle}

JOB DESCRIPTION:
${jobDescription.slice(0, 3000)}

REQUIRED SKILLS: ${requiredSkills.join(', ')}

CURRENT RESUME:
${resumeText}

Return ONLY valid JSON in this exact format:
{
  "tailoredResume": "the full tailored resume text, keeping all facts truthful but reordering/emphasizing skills that match the job",
  "coverLetter": "a 3-paragraph cover letter for this specific role",
  "matchScore": 85,
  "matchingSkills": ["skill1", "skill2"],
  "missingSkills": ["skill3"],
  "highlights": ["key achievement 1 relevant to this role", "key achievement 2"]
}`

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 6000,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) return mockTailorResult(jobTitle, requiredSkills, resumeText)

  try {
    return JSON.parse(jsonMatch[0]) as TailorResult
  } catch {
    return mockTailorResult(jobTitle, requiredSkills, resumeText)
  }
}

function mockTailorResult(jobTitle: string, requiredSkills: string[], resumeText: string): TailorResult {
  const userSkills = ['Scala', 'PySpark', 'Kafka', 'Snowflake', 'Databricks', 'Airflow', 'AWS', 'Python', 'Spark', 'SQL']
  const matchingSkills = requiredSkills.filter(s =>
    userSkills.some(u => u.toLowerCase() === s.toLowerCase())
  )
  const missingSkills = requiredSkills.filter(s =>
    !userSkills.some(u => u.toLowerCase() === s.toLowerCase())
  )

  return {
    tailoredResume: resumeText,
    coverLetter: `Dear Hiring Manager,\n\nI am writing to express my strong interest in the ${jobTitle} position. With 6+ years of experience designing petabyte-scale data pipelines on AWS and GCP, I am confident in my ability to deliver immediate impact.\n\nMy expertise in ${matchingSkills.slice(0, 4).join(', ')} aligns directly with your requirements. At Capgemini, I achieved 55–65% throughput gains and maintained 99.9% data quality SLAs processing 300M+ records daily.\n\nI look forward to discussing how my background in Fintech and Banking data engineering can contribute to your team.\n\nBest regards,\nPranay Joshi`,
    matchScore: Math.round(40 + (matchingSkills.length / Math.max(requiredSkills.length, 1)) * 55),
    matchingSkills,
    missingSkills,
    highlights: [
      'Processed 5–20 TB/day at 300M+ records with 99.9% data quality SLA',
      'Achieved 55–65% throughput gains, reducing batch SLA from 6hrs to <2hrs',
      'Led zero-data-loss migration of 5+ TB mainframe data to Spark data lake',
    ],
  }
}
