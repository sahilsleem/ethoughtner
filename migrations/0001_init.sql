-- Anonymous thoughts storage schema for Cloudflare D1 (zero tracking: no IPs, cookies, or user IDs)
CREATE TABLE IF NOT EXISTS thoughts (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL CHECK (length(trim(content)) BETWEEN 1 AND 2000),
  author TEXT CHECK (author IS NULL OR length(trim(author)) BETWEEN 1 AND 60),
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_thoughts_created_at
  ON thoughts (created_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_thoughts_author_lower
  ON thoughts (lower(author))
  WHERE author IS NOT NULL;

CREATE TABLE IF NOT EXISTS stats (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  total_thoughts INTEGER NOT NULL,
  total_people INTEGER NOT NULL
);

INSERT OR IGNORE INTO thoughts (id, content, author, created_at) VALUES
  ('entry-1', 'Sometimes a whole chapter of your life ends on a random Tuesday and you don''t even notice it was the last time until years later.', NULL, 1),
  ('entry-2', 'I wonder if my dog always follows me into the bathroom because I always follow him outside when he goes, and he just thinks that''s how it works.', NULL, 2),
  ('entry-3', 'The night feels weirdly honest. During the day you''re busy playing a character, and then at 3 AM it''s just you and your actual life sitting across from each other.', 'm.', 3),
  ('entry-4', 'Your stomach thinks all potato is mashed.', NULL, 4),
  ('entry-5', 'Reading a text, deciding I don''t have the emotional energy to reply right now, locking my phone, and then stressing out for the next 4 hours about how I haven''t replied yet.', 'alex', 5),
  ('entry-6', '''Go to bed, you''ll feel better in the morning'' is basically the human version of turning it off and turning it back on again.', NULL, 6),
  ('entry-7', 'When you stay up past midnight scrolling just to put off tomorrow arriving, you''re really just borrowing happiness from tomorrow.', NULL, 7),
  ('entry-8', 'I should ask my barber where he gets his hair cut, then keep going up the chain until I either find the greatest barber on earth or just a bald dude.', 'dev', 8),
  ('entry-9', 'The dreams I remember, I can never remember what they smelled like. Even my most vivid dreams—I can feel everything years later, except zero smell.', NULL, 9),
  ('entry-10', 'Found a crumpled 20 in a winter coat I hadn''t worn in a year. Feels like past me left a tiny survival tip.', NULL, 10),
  ('entry-11', 'Half of being awake at 2 AM is losing an argument you completely made up in your own head while staring at the ceiling.', 'nina', 11),
  ('entry-12', 'A fish''s natural state is underwater, so the only time a fish is technically wet is when it''s out in the air.', NULL, 12);

INSERT OR IGNORE INTO stats (id, total_thoughts, total_people) VALUES (1, 12, 12);
