insert into public.companies (name, domain) values
  ('Google', 'google.com'),
  ('Meta', 'meta.com'),
  ('Capital One', 'capitalone.com'),
  ('Amazon', 'amazon.com'),
  ('Microsoft', 'microsoft.com'),
  ('Goldman Sachs', 'gs.com'),
  ('JPMorgan Chase', 'jpmchase.com'),
  ('Stripe', 'stripe.com'),
  ('McKinsey', 'mckinsey.com'),
  ('Deloitte', 'deloitte.com'),
  ('Acme Corp', 'acme.test'),
  ('Globex', 'globex.test')
on conflict do nothing;

insert into public.tags (slug, label, kind) values
  ('tech', 'Tech/Software', 'industry'),
  ('finance', 'Finance', 'industry'),
  ('consulting', 'Consulting', 'industry'),
  ('marketing', 'Marketing', 'industry'),
  ('healthcare', 'Healthcare', 'industry'),
  ('software-engineering', 'Software Engineering', 'role'),
  ('backend-swe', 'Backend SWE', 'role'),
  ('frontend-swe', 'Frontend SWE', 'role'),
  ('infrastructure', 'Infrastructure', 'role'),
  ('devops', 'DevOps', 'role'),
  ('data-science', 'Data Science', 'role'),
  ('ml-engineering', 'ML Engineering', 'role'),
  ('product-management', 'Product Management', 'role'),
  ('growth-marketing', 'Growth Marketing', 'role'),
  ('quant-dev', 'Quantitative Developer', 'role'),
  ('ma-analyst', 'M&A Analyst', 'role'),
  ('investment-banking', 'Investment Banking', 'role'),
  ('consulting-analyst', 'Consulting Analyst', 'role'),
  ('ux-design', 'UX Design', 'role')
on conflict do nothing;
