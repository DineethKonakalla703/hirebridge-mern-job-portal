const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');
const { LOCAL_RESUMES_DIR } = require('./resumeStorage');

const SAMPLE_PDF_BYTES = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n190\n%%EOF',
  'ascii'
);

const COMPANIES_DATA = [
  {
    recruiterName: 'Sarah Jenkins',
    recruiterEmail: 'recruiter@hirebridge.dev',
    name: 'TechNova Cloud Systems',
    industry: 'Cloud Computing & SaaS',
    location: 'Austin, TX',
    website: 'https://technova.example.com',
    size: '201-500',
    foundedYear: 2018,
    description:
      'TechNova builds developer-first observability and distributed cloud deployment tools used by modern engineering teams worldwide.'
  },
  {
    recruiterName: 'Marcus Vance',
    recruiterEmail: 'marcus@pixelcraft.example.com',
    name: 'PixelCraft Studio',
    industry: 'Digital Product Design',
    location: 'San Francisco, CA',
    website: 'https://pixelcraft.example.com',
    size: '51-200',
    foundedYear: 2020,
    description:
      'Product engineering agency crafting responsive web applications, design systems, and interactive analytics dashboards.'
  },
  {
    recruiterName: 'Priya Nair',
    recruiterEmail: 'priya@finledger.example.com',
    name: 'FinLedger Technologies',
    industry: 'FinTech',
    location: 'New York, NY',
    website: 'https://finledger.example.com',
    size: '201-500',
    foundedYear: 2017,
    description:
      'Modern B2B treasury and automated expense reconciliation platform powered by real-time ledger APIs.'
  },
  {
    recruiterName: 'Daniel Okafor',
    recruiterEmail: 'daniel@medisync.example.com',
    name: 'MediSync HealthTech',
    industry: 'Healthcare Technology',
    location: 'Boston, MA',
    website: 'https://medisync.example.com',
    size: '51-200',
    foundedYear: 2019,
    description:
      'HIPAA-ready patient scheduling, telehealth portals, and clinical workflow automation for outpatient clinics.'
  },
  {
    recruiterName: 'Elena Rostova',
    recruiterEmail: 'elena@cartpulse.example.com',
    name: 'CartPulse Commerce',
    industry: 'E-Commerce Infrastructure',
    location: 'Seattle, WA',
    website: 'https://cartpulse.example.com',
    size: '500+',
    foundedYear: 2015,
    description:
      'High-throughput headless storefront APIs and inventory orchestration powering direct-to-consumer brands.'
  },
  {
    recruiterName: 'Liam Chen',
    recruiterEmail: 'liam@eduspark.example.com',
    name: 'EduSpark Learning',
    industry: 'EdTech',
    location: 'Chicago, IL',
    website: 'https://eduspark.example.com',
    size: '51-200',
    foundedYear: 2021,
    description:
      'Interactive coding bootcamps, project labs, and university skill-assessment software for CS students.'
  },
  {
    recruiterName: 'Sofia Alvarez',
    recruiterEmail: 'sofia@greengrid.example.com',
    name: 'GreenGrid Energy',
    industry: 'CleanTech & IoT',
    location: 'Denver, CO',
    website: 'https://greengrid.example.com',
    size: '11-50',
    foundedYear: 2022,
    description:
      'Smart solar telemetry dashboards and microgrid forecasting tools for commercial buildings.'
  },
  {
    recruiterName: 'Noah Patel',
    recruiterEmail: 'noah@securesphere.example.com',
    name: 'SecureSphere Cyber',
    industry: 'Cybersecurity',
    location: 'Reston, VA',
    website: 'https://securesphere.example.com',
    size: '201-500',
    foundedYear: 2016,
    description:
      'API security posture management, vulnerability scanning, and automated compliance reporting.'
  },
  {
    recruiterName: 'Hannah Kim',
    recruiterEmail: 'hannah@logiflow.example.com',
    name: 'LogiFlow Freight',
    industry: 'Supply Chain & Logistics',
    location: 'Atlanta, GA',
    website: 'https://logiflow.example.com',
    size: '51-200',
    foundedYear: 2018,
    description:
      'Real-time fleet dispatch, warehouse tracking, and route visibility software for regional carriers.'
  },
  {
    recruiterName: 'Victor Morales',
    recruiterEmail: 'victor@streamwave.example.com',
    name: 'StreamWave Media',
    industry: 'Media & Streaming',
    location: 'Los Angeles, CA',
    website: 'https://streamwave.example.com',
    size: '51-200',
    foundedYear: 2020,
    description:
      'Creator monetization tools, live video event portals, and low-latency media asset pipelines.'
  }
];

const JOB_TEMPLATES = [
  { title: 'Junior MERN Stack Developer', type: 'Full-Time', exp: 'Fresher', min: 65000, max: 85000, skills: ['MongoDB', 'Express.js', 'React.js', 'Node.js', 'Tailwind CSS'] },
  { title: 'Frontend React Developer', type: 'Full-Time', exp: '0-1 Years', min: 70000, max: 95000, skills: ['React.js', 'JavaScript', 'HTML5', 'CSS3', 'Redux'] },
  { title: 'Backend Node.js Engineer', type: 'Remote', exp: '1-3 Years', min: 85000, max: 115000, skills: ['Node.js', 'Express.js', 'MongoDB', 'REST API', 'JWT'] },
  { title: 'Software Engineer Intern (MERN)', type: 'Internship', exp: 'Fresher', min: 25000, max: 35000, skills: ['JavaScript', 'React.js', 'Git', 'Node.js'] },
  { title: 'Full Stack JavaScript Developer', type: 'Full-Time', exp: '1-3 Years', min: 90000, max: 120000, skills: ['React.js', 'Node.js', 'MongoDB', 'Docker', 'AWS'] },
  { title: 'UI Engineer (Tailwind & React)', type: 'Remote', exp: '0-1 Years', min: 68000, max: 88000, skills: ['React.js', 'Tailwind CSS', 'Figma', 'Accessibility'] },
  { title: 'API Integration Specialist', type: 'Contract', exp: '1-3 Years', min: 75000, max: 98000, skills: ['REST APIs', 'Node.js', 'Postman', 'OAuth2'] },
  { title: 'Junior QA Automation Engineer', type: 'Full-Time', exp: 'Fresher', min: 58000, max: 76000, skills: ['Jest', 'Supertest', 'JavaScript', 'Postman'] },
  { title: 'Associate Cloud Platform Engineer', type: 'Full-Time', exp: '1-3 Years', min: 88000, max: 112000, skills: ['Linux', 'Docker', 'Node.js', 'CI/CD'] },
  { title: 'Part-Time Web Support Developer', type: 'Part-Time', exp: '0-1 Years', min: 35000, max: 48000, skills: ['HTML5', 'CSS3', 'JavaScript', 'React.js'] },
  { title: 'Senior Full Stack Architect', type: 'Full-Time', exp: '5+ Years', min: 135000, max: 170000, skills: ['Node.js', 'React.js', 'MongoDB', 'System Design'] },
  { title: 'Product Engineering Intern', type: 'Internship', exp: 'Fresher', min: 28000, max: 36000, skills: ['JavaScript', 'Express.js', 'MongoDB', 'React.js'] },
  { title: 'Database & Mongoose Specialist', type: 'Remote', exp: '3-5 Years', min: 110000, max: 140000, skills: ['MongoDB', 'Mongoose', 'Aggregation', 'Indexing'] },
  { title: 'Junior DevOps & Release Engineer', type: 'Full-Time', exp: '0-1 Years', min: 72000, max: 92000, skills: ['GitHub Actions', 'Docker', 'Nginx', 'Node.js'] },
  { title: 'Technical Support Engineer (APIs)', type: 'Full-Time', exp: '0-1 Years', min: 60000, max: 78000, skills: ['REST APIs', 'JSON', 'Postman', 'JavaScript'] },
  { title: 'React Native / Web Developer', type: 'Contract', exp: '1-3 Years', min: 82000, max: 108000, skills: ['React.js', 'Axios', 'Context API', 'REST'] },
  { title: 'Graduate Software Trainee', type: 'Full-Time', exp: 'Fresher', min: 55000, max: 70000, skills: ['JavaScript', 'Node.js', 'SQL', 'MongoDB'] },
  { title: 'Mid-Level Express.js Developer', type: 'Remote', exp: '3-5 Years', min: 105000, max: 132000, skills: ['Express.js', 'Node.js', 'Security', 'Redis'] },
  { title: 'Web Performance Engineer', type: 'Full-Time', exp: '1-3 Years', min: 92000, max: 118000, skills: ['React.js', 'Vite', 'Core Web Vitals', 'JavaScript'] },
  { title: 'Junior Security Analyst (AppSec)', type: 'Full-Time', exp: '0-1 Years', min: 74000, max: 96000, skills: ['OWASP', 'JWT', 'Node.js', 'Express.js'] },
  { title: 'Junior Solutions Developer', type: 'Full-Time', exp: 'Fresher', min: 62000, max: 80000, skills: ['JavaScript', 'React.js', 'Express.js', 'MongoDB'] },
  { title: 'Frontend Dashboard Developer', type: 'Remote', exp: '1-3 Years', min: 84000, max: 106000, skills: ['React.js', 'Tailwind CSS', 'Axios', 'Charts'] },
  { title: 'Backend Micro-Utility Engineer', type: 'Full-Time', exp: '3-5 Years', min: 112000, max: 138000, skills: ['Node.js', 'MongoDB', 'Testing', 'Jest'] },
  { title: 'Summer Web Development Intern', type: 'Internship', exp: 'Fresher', min: 24000, max: 32000, skills: ['HTML5', 'CSS3', 'React.js', 'Git'] },
  { title: 'Associate Full Stack Engineer', type: 'Full-Time', exp: '0-1 Years', min: 72000, max: 90000, skills: ['MERN', 'REST API', 'Tailwind CSS', 'Git'] },
  { title: 'Platform Reliability Developer', type: 'Remote', exp: '3-5 Years', min: 118000, max: 145000, skills: ['Node.js', 'Monitoring', 'MongoDB', 'Docker'] },
  { title: 'Junior JavaScript Developer', type: 'Full-Time', exp: 'Fresher', min: 60000, max: 78000, skills: ['ES6+', 'React.js', 'Node.js', 'CSS3'] },
  { title: 'E-Commerce Frontend Engineer', type: 'Full-Time', exp: '1-3 Years', min: 86000, max: 110000, skills: ['React.js', 'Vite', 'Tailwind CSS', 'REST'] },
  { title: 'Healthcare Portal Developer', type: 'Remote', exp: '1-3 Years', min: 88000, max: 114000, skills: ['React.js', 'Node.js', 'RBAC', 'MongoDB'] },
  { title: 'EdTech Content Platform Engineer', type: 'Full-Time', exp: '0-1 Years', min: 68000, max: 86000, skills: ['React.js', 'Express.js', 'MongoDB', 'Cloudinary'] },
  { title: 'Logistics Portal Full Stack Dev', type: 'Full-Time', exp: '1-3 Years', min: 85000, max: 109000, skills: ['React.js', 'Node.js', 'Mongoose', 'Axios'] },
  { title: 'Media Dashboard UI Developer', type: 'Part-Time', exp: '0-1 Years', min: 40000, max: 52000, skills: ['React.js', 'Tailwind CSS', 'JavaScript'] }
];

const seedDatabase = async (closeConnection = true, mongoUri = undefined) => {
  await connectDB(mongoUri);

  console.log('Clearing existing database records...');
  await Promise.all([
    Application.deleteMany({}),
    SavedJob.deleteMany({}),
    Job.deleteMany({}),
    Company.deleteMany({}),
    CandidateProfile.deleteMany({}),
    User.deleteMany({})
  ]);

  if (!fs.existsSync(LOCAL_RESUMES_DIR)) {
    fs.mkdirSync(LOCAL_RESUMES_DIR, { recursive: true });
  }

  console.log('Creating demo Admin & Candidate accounts...');
  const adminUser = await User.create({
    name: 'Platform Administrator',
    email: 'admin@hirebridge.dev',
    password: 'Password@123',
    role: 'admin',
    isActive: true
  });

  const candidateDemo = await User.create({
    name: 'Alex Rivera',
    email: 'candidate@hirebridge.dev',
    password: 'Password@123',
    role: 'candidate',
    isActive: true
  });

  const sampleResumeFilename = `${candidateDemo._id}_sample_resume.pdf`;
  fs.writeFileSync(path.join(LOCAL_RESUMES_DIR, sampleResumeFilename), SAMPLE_PDF_BYTES);

  await CandidateProfile.create({
    user: candidateDemo._id,
    headline: 'Computer Science Fresher | MERN Stack Developer',
    phone: '+1 512-555-0148',
    location: 'Austin, TX',
    bio: 'Final-year Computer Science graduate passionate about building full-stack web applications using MongoDB, Express.js, React, and Node.js.',
    experienceYears: 0.5,
    skills: ['JavaScript', 'React.js', 'Node.js', 'Express.js', 'MongoDB', 'Tailwind CSS', 'Git'],
    education: [
      {
        institution: 'State University of Technology',
        degree: 'B.S.',
        fieldOfStudy: 'Computer Science',
        startYear: 2022,
        endYear: 2026,
        grade: '3.8 GPA'
      }
    ],
    resume: {
      storageType: 'local',
      publicId: sampleResumeFilename,
      filename: sampleResumeFilename,
      originalName: 'Alex_Rivera_MERN_Resume.pdf',
      mimeType: 'application/pdf',
      size: SAMPLE_PDF_BYTES.length,
      url: `/api/candidates/resume/${candidateDemo._id}`,
      uploadedAt: new Date()
    },
    githubUrl: 'https://github.com/alexrivera-dev',
    linkedinUrl: 'https://linkedin.com/in/alexrivera-dev',
    portfolioUrl: 'https://alexrivera.dev'
  });

  const extraCandidate = await User.create({
    name: 'Maya Lin',
    email: 'maya.candidate@hirebridge.dev',
    password: 'Password@123',
    role: 'candidate',
    isActive: true
  });
  const mayaResumeFile = `${extraCandidate._id}_maya_resume.pdf`;
  fs.writeFileSync(path.join(LOCAL_RESUMES_DIR, mayaResumeFile), SAMPLE_PDF_BYTES);
  await CandidateProfile.create({
    user: extraCandidate._id,
    headline: 'Frontend React & UI Engineer',
    location: 'Seattle, WA',
    experienceYears: 1,
    skills: ['React.js', 'Tailwind CSS', 'JavaScript', 'HTML5', 'CSS3'],
    resume: {
      storageType: 'local',
      publicId: mayaResumeFile,
      filename: mayaResumeFile,
      originalName: 'Maya_Lin_Resume.pdf',
      mimeType: 'application/pdf',
      size: SAMPLE_PDF_BYTES.length,
      url: `/api/candidates/resume/${extraCandidate._id}`,
      uploadedAt: new Date()
    }
  });

  console.log('Creating 10 recruiters and 10 company profiles...');
  const recruitersAndCompanies = [];
  for (const comp of COMPANIES_DATA) {
    const recruiter = await User.create({
      name: comp.recruiterName,
      email: comp.recruiterEmail,
      password: 'Password@123',
      role: 'recruiter',
      isActive: true
    });

    const company = await Company.create({
      recruiter: recruiter._id,
      name: comp.name,
      industry: comp.industry,
      location: comp.location,
      website: comp.website,
      size: comp.size,
      foundedYear: comp.foundedYear,
      description: comp.description
    });

    recruitersAndCompanies.push({ recruiter, company });
  }

  console.log(`Creating ${JOB_TEMPLATES.length} realistic job listings...`);
  const createdJobs = [];
  for (let i = 0; i < JOB_TEMPLATES.length; i += 1) {
    const tpl = JOB_TEMPLATES[i];
    const owner = recruitersAndCompanies[i % recruitersAndCompanies.length];
    const job = await Job.create({
      recruiter: owner.recruiter._id,
      company: owner.company._id,
      title: tpl.title,
      location: tpl.type === 'Remote' ? 'Remote' : owner.company.location,
      jobType: tpl.type,
      experienceLevel: tpl.exp,
      salaryMin: tpl.min,
      salaryMax: tpl.max,
      currency: 'USD',
      openings: (i % 3) + 1,
      skillsRequired: tpl.skills,
      description: `${owner.company.name} is seeking a motivated ${tpl.title} to join our product engineering team. You will collaborate with designers and senior engineers to deliver clean, maintainable features using modern web technologies.`,
      responsibilities: [
        'Develop and maintain responsive frontend components and RESTful backend APIs',
        'Write clean, well-tested JavaScript code and participate in peer code reviews',
        'Collaborate with cross-functional teams to ship reliable product increments'
      ],
      requirements: [
        `Hands-on experience with ${tpl.skills.slice(0, 3).join(', ')}`,
        'Strong problem-solving skills and understanding of HTTP, REST, and Git workflows',
        'Clear written and verbal communication skills'
      ],
      isActive: true
    });
    createdJobs.push(job);
  }

  // Seed initial applications and saved jobs for demo realism
  await Application.create([
    {
      job: createdJobs[0]._id,
      candidate: candidateDemo._id,
      recruiter: createdJobs[0].recruiter,
      status: 'Shortlisted',
      coverLetter: 'Excited to apply my MERN stack projects to TechNova Cloud Systems!',
      resumeSnapshot: {
        url: `/api/candidates/resume/${candidateDemo._id}`,
        filename: sampleResumeFilename,
        originalName: 'Alex_Rivera_MERN_Resume.pdf',
        storageType: 'local'
      },
      statusHistory: [
        { status: 'Applied', note: 'Application submitted by candidate' },
        { status: 'Under Review', note: 'Recruiter opened profile' },
        { status: 'Shortlisted', note: 'Invited for technical screen' }
      ]
    },
    {
      job: createdJobs[1]._id,
      candidate: candidateDemo._id,
      recruiter: createdJobs[1].recruiter,
      status: 'Applied',
      coverLetter: 'Passionate about React.js and clean UI design.',
      resumeSnapshot: {
        url: `/api/candidates/resume/${candidateDemo._id}`,
        filename: sampleResumeFilename,
        originalName: 'Alex_Rivera_MERN_Resume.pdf',
        storageType: 'local'
      },
      statusHistory: [{ status: 'Applied', note: 'Application submitted by candidate' }]
    },
    {
      job: createdJobs[0]._id,
      candidate: extraCandidate._id,
      recruiter: createdJobs[0].recruiter,
      status: 'Under Review',
      coverLetter: 'Looking forward to contributing to TechNova frontend.',
      resumeSnapshot: {
        url: `/api/candidates/resume/${extraCandidate._id}`,
        filename: mayaResumeFile,
        originalName: 'Maya_Lin_Resume.pdf',
        storageType: 'local'
      },
      statusHistory: [
        { status: 'Applied', note: 'Application submitted by candidate' },
        { status: 'Under Review', note: 'Profile under review' }
      ]
    }
  ]);

  await SavedJob.create([
    { candidate: candidateDemo._id, job: createdJobs[2]._id },
    { candidate: candidateDemo._id, job: createdJobs[4]._id }
  ]);

  console.log('Seed completed successfully!');
  console.log(`- Admin: ${adminUser.email} / Password@123`);
  console.log(`- Candidate: ${candidateDemo.email} / Password@123`);
  console.log(`- Recruiter: recruiter@hirebridge.dev / Password@123`);
  console.log(`- Companies: ${recruitersAndCompanies.length}`);
  console.log(`- Jobs: ${createdJobs.length}`);

  if (closeConnection) {
    await mongoose.connection.close();
  }
};

if (require.main === module) {
  seedDatabase(true).catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
