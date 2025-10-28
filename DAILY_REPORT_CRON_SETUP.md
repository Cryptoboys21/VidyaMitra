# Daily Parent Report Cron Job Setup

This document provides instructions for setting up the automated daily parent report system.

## Overview

The daily parent report automatically sends email summaries to parents every day at 8 PM IST, containing:
- Questions asked by their child
- Practice test scores
- Time spent learning
- Strong and weak topics
- Recent activity

## Prerequisites

1. Email system must be configured (Resend API key added)
2. Parent-student relationships must be established in the database

## Setup Instructions

### Step 1: Enable Required PostgreSQL Extensions

The cron job system requires two PostgreSQL extensions:

```sql
-- Enable pg_cron for scheduling
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Enable pg_net for HTTP requests (already enabled)
CREATE EXTENSION IF NOT EXISTS pg_net;
```

**Note:** `pg_cron` may need to be enabled through your database provider's dashboard if it's not available via SQL.

### Step 2: Create the Cron Job

Run this SQL query to schedule the daily report:

```sql
SELECT cron.schedule(
  'send-daily-parent-reports',
  '0 20 * * *', -- Every day at 8:00 PM (20:00 server time)
  $$
  DO $$
  DECLARE
    parent_record RECORD;
  BEGIN
    -- Loop through all parent-student relationships
    FOR parent_record IN 
      SELECT DISTINCT ps.parent_id, ps.student_id
      FROM parent_students ps
      INNER JOIN profiles parent ON parent.id = ps.parent_id
      INNER JOIN email_preferences ep ON ep.user_id = ps.parent_id
      WHERE ep.daily_reports = true
    LOOP
      -- Call the edge function for each parent-student pair
      PERFORM net.http_post(
        url := 'https://xjpimmssjqiqoogrzgpg.supabase.co/functions/v1/send-daily-parent-report',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer YOUR_SERVICE_ROLE_KEY_HERE'
        ),
        body := jsonb_build_object(
          'parentId', parent_record.parent_id,
          'studentId', parent_record.student_id
        )
      );
    END LOOP;
  END $$;
  $$
);
```

**Important:** Replace `YOUR_SERVICE_ROLE_KEY_HERE` with your actual Supabase service role key.

### Step 3: Verify the Cron Job

Check if the cron job was created successfully:

```sql
SELECT * FROM cron.job WHERE jobname = 'send-daily-parent-reports';
```

### Step 4: Test the Setup

Manually trigger the cron job to test:

```sql
-- Find the job ID
SELECT jobid FROM cron.job WHERE jobname = 'send-daily-parent-reports';

-- Run it manually (replace 1 with your actual job ID)
SELECT cron.run_job(1);
```

Alternatively, test by calling the edge function directly:

```bash
curl -X POST https://xjpimmssjqiqoogrzgpg.supabase.co/functions/v1/send-daily-parent-report \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -d '{"parentId":"parent-uuid-here","studentId":"student-uuid-here"}'
```

## Timezone Configuration

The cron job runs at **20:00 server time**. If your database server is not in IST (UTC+5:30), you may need to adjust the schedule:

- For UTC servers: Use `'30 14 * * *'` (2:30 PM UTC = 8:00 PM IST)
- For other timezones: Calculate the appropriate time

## Monitoring

### View Cron Job Execution History

```sql
SELECT * FROM cron.job_run_details 
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'send-daily-parent-reports')
ORDER BY start_time DESC
LIMIT 10;
```

### Check Email Logs

```sql
SELECT * FROM email_logs 
WHERE email_type = 'parent-daily-report'
ORDER BY sent_at DESC
LIMIT 20;
```

## Troubleshooting

### No emails being sent?

1. Check if parents have `daily_reports` enabled in `email_preferences`:
   ```sql
   SELECT * FROM email_preferences WHERE daily_reports = true;
   ```

2. Verify parent-student relationships exist:
   ```sql
   SELECT * FROM parent_students;
   ```

3. Check edge function logs:
   - Go to Lovable Cloud Dashboard → Functions → send-daily-parent-report → Logs

4. Verify Resend API key is configured:
   - Go to Lovable Cloud Dashboard → Secrets → Check RESEND_API_KEY

### Emails sent at wrong time?

Check your database server timezone and adjust the cron schedule accordingly.

### Cron job not running?

1. Verify `pg_cron` extension is enabled
2. Check if the cron job exists: `SELECT * FROM cron.job;`
3. Check for errors: `SELECT * FROM cron.job_run_details ORDER BY start_time DESC;`

## Disabling the Cron Job

To temporarily disable:

```sql
SELECT cron.unschedule('send-daily-parent-reports');
```

To re-enable, run the "Create the Cron Job" SQL again.

## Manual Sending

Parents can also trigger reports manually from their dashboard using the "Send Test Report Now" button in the Daily Report Settings component.

---

**Last Updated:** October 28, 2025
