# EC2 deployment setup

The `Build, publish, and deploy to EC2` workflow builds a Docker image, pushes
it to ECR, then asks Systems Manager (SSM) to pull and run the image on the
configured EC2 instance. It deploys commits pushed to `main` only after the
existing validation job passes. You can also start it manually from GitHub
Actions on `main`.

## GitHub Actions secrets

Create these repository secrets (or add them to the `production` environment):

| Secret | Value |
| --- | --- |
| `AWS_ACCESS_KEY_ID` | IAM access key allowed to push to the one ECR repository and send/poll SSM commands for the target instance. |
| `AWS_SECRET_ACCESS_KEY` | Matching IAM secret access key. |
| `AWS_REGION` | `us-east-1`. |
| `EC2_INSTANCE_ID` | Target instance ID, such as `i-...`. |
| `ECR_REPOSITORY_URL` | Full repository URI, such as `123456789012.dkr.ecr.us-east-1.amazonaws.com/vaultline`. |
| `SUPABASE_PROJECT_URL` | Public project URL, such as `https://<project-ref>.supabase.co`. |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase `sb_publishable_...` key. This value is public and embedded into the browser bundle. |

The workflow maps the two Supabase secrets to the exact build variable names
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` expected
by `src/lib/supabase/config.ts`. Do not map `SUPABASE_SECRET` into either
variable. The application must not receive a Supabase secret/service-role key.

## EC2 instance setup

Use an Amazon Linux or Ubuntu instance with Docker, AWS CLI, SSM Agent, and curl
installed. Attach an instance profile that permits SSM managed-instance access
and `ecr:GetAuthorizationToken`, plus pull access (`ecr:BatchGetImage`,
`ecr:GetDownloadUrlForLayer`, `ecr:BatchCheckLayerAvailability`) to this ECR
repository. Ensure the instance can reach the SSM and ECR endpoints (through
NAT or VPC endpoints), and is registered as an online SSM managed instance.

Create `/opt/vaultline/.env` on the instance, owned by root and mode `600`.
Populate it through the instance's secure administration channel. Example
non-secret settings:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<value>
APP_ORIGIN=https://<your-domain>
SECURITY_DATA_ENABLED=false
VAULT_ENABLED=false
```

Only add `ENCRYPTION_KEY`, `ENCRYPTION_KEY_ID`, or other server credentials
after generating/storing them through your approved secret-management process.
Never put `SUPABASE_SECRET` or a service-role key in the application env file.
Keep `VAULT_ENABLED` and `SECURITY_DATA_ENABLED` false until the migration,
identity restoration, recovery, and security release gates in
`VAULT_OPERATIONS.md` are complete. The current risk register records a real-
secret release decision of **NO-GO**.

The container listens on port 3000. Put TLS and an HTTP reverse proxy or load
balancer in front of it; expose only the required public HTTPS ports. The
workflow checks that the app responds on localhost after each deployment.
