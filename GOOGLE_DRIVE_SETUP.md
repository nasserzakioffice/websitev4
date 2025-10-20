# Google Drive Integration Setup

This application uses Google Drive to store client and case files. Follow these steps to configure Google Drive integration.

## Prerequisites

You provided a Google Client ID: `655657675461-0o7f99knmpgkdbg0g75gatb07f82oke1.apps.googleusercontent.com`

You'll need to complete the Google Cloud Console setup to get the remaining credentials.

## Step 1: Get Google Drive API Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project or create a new one
3. Enable the Google Drive API:
   - Navigate to "APIs & Services" > "Library"
   - Search for "Google Drive API"
   - Click "Enable"

## Step 2: Create OAuth 2.0 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. Select "Web application"
4. Add authorized redirect URIs (for local testing):
   - `http://localhost:3000`
   - `http://localhost:8080`
5. Note down:
   - Client ID (you already have this)
   - Client Secret

## Step 3: Get Refresh Token

Since this is a server-side integration, you need a refresh token. Use this temporary script:

1. Create a file `get-refresh-token.html`:

```html
<!DOCTYPE html>
<html>
<head>
    <title>Get Google Drive Refresh Token</title>
</head>
<body>
    <h1>Get Google Drive Refresh Token</h1>
    <button onclick="authorize()">Authorize</button>
    <pre id="result"></pre>

    <script>
        const CLIENT_ID = '655657675461-0o7f99knmpgkdbg0g75gatb07f82oke1.apps.googleusercontent.com';
        const CLIENT_SECRET = 'YOUR_CLIENT_SECRET_HERE'; // Add your client secret
        const REDIRECT_URI = 'http://localhost:8080';
        const SCOPE = 'https://www.googleapis.com/auth/drive.file';

        function authorize() {
            const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
                `client_id=${CLIENT_ID}&` +
                `redirect_uri=${REDIRECT_URI}&` +
                `response_type=code&` +
                `scope=${SCOPE}&` +
                `access_type=offline&` +
                `prompt=consent`;

            window.location.href = authUrl;
        }

        // After redirect, extract code from URL
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');

        if (code) {
            document.getElementById('result').textContent = 'Authorization code: ' + code;

            // Now exchange code for tokens
            fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams({
                    code: code,
                    client_id: CLIENT_ID,
                    client_secret: CLIENT_SECRET,
                    redirect_uri: REDIRECT_URI,
                    grant_type: 'authorization_code',
                }),
            })
            .then(response => response.json())
            .then(data => {
                document.getElementById('result').textContent =
                    'Refresh Token (save this!):\n' + data.refresh_token +
                    '\n\nAccess Token:\n' + data.access_token;
            })
            .catch(error => {
                document.getElementById('result').textContent = 'Error: ' + error;
            });
        }
    </script>
</body>
</html>
```

2. Serve this file locally (e.g., `python -m http.server 8080`)
3. Open `http://localhost:8080/get-refresh-token.html`
4. Click "Authorize" and grant permissions
5. Copy the refresh token displayed

## Step 4: Configure Supabase Environment Variables

The edge function needs these environment variables configured in Supabase:

1. Go to your Supabase project dashboard
2. Navigate to "Edge Functions" > "Settings"
3. Add the following secrets:

```
GOOGLE_CLIENT_ID=655657675461-0o7f99knmpgkdbg0g75gatb07f82oke1.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_REFRESH_TOKEN=your_refresh_token_here
```

## How It Works

1. **Upload Flow**:
   - User selects a file in the application
   - File is converted to base64
   - Sent to Supabase Edge Function
   - Edge Function uploads to Google Drive
   - File metadata stored in database

2. **Download Flow**:
   - User clicks download button
   - Direct link to Google Drive file opens
   - File downloads from Google Drive

3. **Delete Flow**:
   - User deletes a file
   - Edge Function deletes from Google Drive
   - Database record is removed

## File Organization

Files are stored in your Google Drive with public read access. You can optionally:

1. Create a folder in Google Drive for case files
2. Get the folder ID from the URL
3. Pass it as `folderId` when uploading files

## Security Notes

- All API credentials are stored securely in Supabase edge function environment
- Only authenticated users can upload/delete files
- Files are made publicly readable (anyone with link can view)
- Consider implementing additional access controls if needed

## Testing

Once configured:

1. Log in to the application
2. Navigate to a client or case
3. Click "Upload File"
4. Select a file and upload
5. Verify it appears in Google Drive
6. Test download and delete functionality
