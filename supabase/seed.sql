-- Crystal People (Lite) — demo data
-- Run after schema.sql in a dedicated demo project. This clears existing
-- employees, reviews and cached summaries before loading the sample data.
-- Review months are relative to today, so the demo always has the last
-- 3 months filled in and the current month only partly done.

begin;

delete from ai_summaries;
delete from reviews;
delete from employees;

insert into employees (username, full_name, role, title, department) values
  ('priya',     'Priya Sharma',     'manager',  'Team Lead',              'Delivery'),
  ('aarav',     'Aarav Mehta',      'employee', 'Senior Analyst',         'Analytics'),
  ('diya',      'Diya Kapoor',      'employee', 'Analyst',                'Analytics'),
  ('rohan',     'Rohan Verma',      'employee', 'Research Associate',     'Research'),
  ('ananya',    'Ananya Iyer',      'employee', 'Research Associate',     'Research'),
  ('vikram',    'Vikram Singh',     'employee', 'Data Engineer',          'Engineering'),
  ('sneha',     'Sneha Nair',       'employee', 'Analyst',                'Analytics'),
  ('kabir',     'Kabir Khan',       'employee', 'Frontend Developer',     'Engineering'),
  ('meera',     'Meera Joshi',      'employee', 'Senior Research Analyst','Research'),
  ('arjun',     'Arjun Reddy',      'employee', 'Backend Developer',      'Engineering'),
  ('isha',      'Isha Gupta',       'employee', 'Junior Analyst',         'Analytics'),
  ('nikhil',    'Nikhil Das',       'employee', 'QA Engineer',            'Engineering'),
  ('pooja',     'Pooja Pillai',     'employee', 'Content Writer',         'Content'),
  ('rahul',     'Rahul Bose',       'employee', 'Data Scientist',         'Analytics'),
  ('tanvi',     'Tanvi Shah',       'employee', 'UX Designer',            'Design'),
  ('siddharth', 'Siddharth Rao',    'employee', 'Research Associate',     'Research'),
  ('kavya',     'Kavya Menon',      'employee', 'Content Editor',         'Content'),
  ('aditya',    'Aditya Kulkarni',  'employee', 'Backend Developer',      'Engineering'),
  ('riya',      'Riya Chatterjee',  'employee', 'Analyst',                'Analytics'),
  ('farhan',    'Farhan Ali',       'employee', 'Visual Designer',        'Design'),
  ('neha',      'Neha Agarwal',     'employee', 'Project Coordinator',    'Delivery');

-- (username, months_ago, output_quality, attendance, teamwork, comment)
with m as (select date_trunc('month', now())::date as cur),
mgr as (select id from employees where username = 'priya'),
v (username, off, oq, att, tw, comment) as (values
  -- Aarav: consistently strong
  ('aarav', 3, 4, 5, 4, 'Delivered the retail pricing dashboard two days early with zero data errors in QA. Could involve juniors more when splitting work.'),
  ('aarav', 2, 5, 5, 4, 'Led the churn model refresh end to end; client called out the clarity of his methodology slide. Still tends to work alone on tricky queries.'),
  ('aarav', 1, 5, 5, 5, 'Mentored Isha through her first client deliverable and paired with Riya on SQL reviews. Output quality remains excellent.'),
  ('aarav', 0, 5, 5, 5, 'Another strong month: automated the weekly KPI pack, saving the team about 4 hours a week.'),
  -- Diya: clear improvement in quality
  ('diya', 3, 2, 4, 3, 'Two reports went back for rework because of formula errors in the summary tables. Needs to self-check before submitting.'),
  ('diya', 2, 3, 4, 3, 'Fewer errors than last month after she started using the QA checklist. Still one late correction on the Q3 deck.'),
  ('diya', 1, 4, 4, 4, 'No rework requested on any of her four deliverables. Helped Sneha clean up the survey dataset.'),
  ('diya', 0, 4, 5, 4, 'Kept the error-free streak going and was on time every day. Good momentum.'),
  -- Rohan: attendance sliding
  ('rohan', 3, 4, 5, 4, 'Solid research on the EV battery supply chain report; sources were well documented.'),
  ('rohan', 2, 4, 3, 4, 'Good quality work, but missed two stand-ups and logged in late on several days without notice.'),
  ('rohan', 1, 3, 2, 3, 'Was absent for 4 unplanned days; the competitor tracker slipped by a week as a result.'),
  ('rohan', 0, 3, 2, 3, 'Attendance has not improved. We discussed a fixed start time; need to see it hold next month.'),
  -- Ananya: great teammate, average output
  ('ananya', 3, 3, 4, 5, 'Always the first to help when someone is stuck. Her own deliverables need deeper analysis.'),
  ('ananya', 2, 3, 4, 5, 'Organised the knowledge-sharing session on secondary research tools. Report conclusions were a bit generic.'),
  ('ananya', 1, 3, 5, 5, 'Great support to the team during the audit crunch. Good work, keep it up.'),
  -- Vikram: struggling across the board
  ('vikram', 3, 2, 3, 2, 'Pipeline failures went unnoticed for two days. Needs to set up alerting and communicate blockers early.'),
  ('vikram', 2, 2, 2, 2, 'Missed the migration deadline and did not flag it until the day of. Several late log-ins.'),
  ('vikram', 1, 2, 3, 2, 'Needs improvement.'),
  -- Sneha: steady
  ('sneha', 3, 4, 4, 4, 'Reliable on the monthly market sizing updates. Good collaboration with the research team.'),
  ('sneha', 2, 4, 4, 4, 'Consistent and dependable. Delivered all survey cuts on time.'),
  ('sneha', 1, 4, 5, 4, 'Cleaned and documented the consumer survey dataset, which the whole team now uses.'),
  ('sneha', 0, 4, 4, 4, 'Good, steady month with all deliverables on time.'),
  -- Kabir: comment does not match teamwork score
  ('kabir', 3, 4, 4, 3, 'Shipped the new filters on the client portal. Code reviews with Arjun were tense at times.'),
  ('kabir', 2, 4, 4, 2, 'Great team player, always helping others and very collaborative.'),
  ('kabir', 1, 5, 4, 3, 'Rebuilt the report viewer; page load dropped from 6s to 1.5s. Communication in stand-ups has improved.'),
  -- Meera: top performer
  ('meera', 3, 5, 5, 5, 'Her pharma pipeline report became the template for the team. Mentors two associates.'),
  ('meera', 2, 5, 5, 4, 'Excellent analysis on the APAC entry study. Was stretched thin and less available to the team this month.'),
  ('meera', 1, 5, 5, 5, 'Delivered three client studies with no revisions and ran the onboarding for new joiners.'),
  ('meera', 0, 5, 5, 5, 'Outstanding month. Client renewed the retainer citing her work.'),
  -- Arjun: declining output quality
  ('arjun', 3, 5, 4, 4, 'API refactor was clean and well tested.'),
  ('arjun', 2, 4, 4, 4, 'Good month overall; one production bug in the export endpoint.'),
  ('arjun', 1, 3, 4, 3, 'Three bugs escaped to production, two from skipped tests. Rushed work before deadlines.'),
  -- Isha: new joiner
  ('isha', 2, 3, 5, 4, 'First month: picking up SQL quickly and asks good questions. Always on time.'),
  ('isha', 1, 3, 5, 4, 'Completed her first client deliverable with support from Aarav. Needs to build confidence presenting findings.'),
  -- Nikhil: flat average
  ('nikhil', 3, 3, 4, 3, 'Test coverage is adequate. Could be more proactive in finding edge cases.'),
  ('nikhil', 2, 3, 4, 3, 'Did the job.'),
  ('nikhil', 1, 3, 4, 3, 'Regression suite runs reliably. Would like to see him propose improvements to the test strategy.'),
  -- Pooja: attendance improving
  ('pooja', 3, 4, 2, 4, 'Strong writing on the sustainability whitepaper, but missed 3 days without informing the team.'),
  ('pooja', 2, 4, 3, 4, 'Attendance better after our conversation; one unplanned absence. Writing quality remains high.'),
  ('pooja', 1, 4, 4, 4, 'Full attendance this month and met every content deadline.'),
  -- Rahul: strong output, weak teamwork
  ('rahul', 3, 5, 4, 2, 'Forecasting model accuracy improved to 92%. Dismissive in design reviews and rarely shares his notebooks.'),
  ('rahul', 2, 5, 4, 2, 'Excellent technical output. Two teammates raised concerns about how he responds to questions.'),
  ('rahul', 1, 5, 4, 3, 'Started documenting his models and shared them in the team drive. Some improvement in reviews.'),
  -- Tanvi: steady high
  ('tanvi', 3, 4, 5, 5, 'Redesigned the dashboard navigation; usability test task time dropped by 30%.'),
  ('tanvi', 2, 5, 5, 5, 'Ran three client workshops and the design system is now used across all projects.'),
  ('tanvi', 1, 4, 5, 5, 'Good month. Supported Farhan on the brand refresh.'),
  ('tanvi', 0, 5, 5, 4, 'Delivered the mobile prototype a week ahead of plan.'),
  -- Siddharth: mixed
  ('siddharth', 3, 3, 3, 4, 'Report was okay but sources were thin in the regulatory section.'),
  ('siddharth', 2, 4, 3, 4, 'Much better sourcing on the fintech landscape study.'),
  ('siddharth', 1, 3, 3, 4, 'Average month.'),
  -- Kavya: solid
  ('kavya', 3, 4, 4, 4, 'Edited 12 reports with a quick turnaround and caught a major factual error before release.'),
  ('kavya', 2, 4, 4, 5, 'Built the style guide with Pooja; it has cut editing back-and-forth noticeably.'),
  ('kavya', 1, 4, 4, 4, 'Dependable as always.'),
  -- Aditya: dip then recovery
  ('aditya', 3, 4, 4, 4, 'Delivered the auth service on schedule.'),
  ('aditya', 2, 2, 3, 3, 'Struggled with the queue migration and the rollout had to be reverted twice.'),
  ('aditya', 1, 4, 4, 4, 'Recovered well: wrote the post-mortem and the migration went out cleanly on the third attempt.'),
  -- Riya: improving
  ('riya', 3, 3, 4, 3, 'Learning the tooling. Dashboards need more polish before review.'),
  ('riya', 2, 3, 4, 4, 'Paired with Aarav on SQL reviews; queries are cleaner.'),
  ('riya', 1, 4, 4, 4, 'First dashboard shipped to a client with no rework.'),
  -- Farhan: slight dip
  ('farhan', 3, 4, 4, 4, 'Brand refresh concepts were well received.'),
  ('farhan', 2, 4, 4, 4, 'Good execution on the campaign assets.'),
  ('farhan', 1, 3, 4, 4, 'Final brand files were delivered late and needed two rounds of fixes.'),
  -- Neha: strong coordinator
  ('neha', 3, 4, 5, 5, 'Kept four parallel projects on schedule and the weekly status notes are excellent.'),
  ('neha', 2, 4, 5, 5, 'Handled the client escalation calmly and reset the timeline with buy-in from all sides.'),
  ('neha', 1, 5, 5, 5, 'Introduced the shared delivery tracker; no deadlines missed across the team this month.')
)
insert into reviews (employee_id, reviewer_id, review_month, output_quality, attendance, teamwork, comment, created_at, updated_at)
select e.id,
       (select id from mgr),
       (m.cur - make_interval(months => v.off))::date,
       v.oq, v.att, v.tw, v.comment,
       least(now(), (m.cur - make_interval(months => v.off))::timestamptz + interval '25 days'),
       least(now(), (m.cur - make_interval(months => v.off))::timestamptz + interval '25 days')
from v
join employees e on e.username = v.username
cross join m;

commit;
