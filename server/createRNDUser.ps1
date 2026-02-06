# PowerShell script to create R&D user
Write-Host "`n🔐 Step 1: Logging in as HR Admin...`n"

# Login as HR
$loginBody = @{
    employeeId = 'hr_admin'
    password = 'hr123456'
} | ConvertTo-Json

try {
    $loginResponse = Invoke-RestMethod -Uri 'http://localhost:5000/api/auth/login' -Method Post -Body $loginBody -ContentType 'application/json'
    $token = $loginResponse.token
    Write-Host "✅ HR Login successful!`n"
    
    Write-Host "👤 Step 2: Creating R&D user...`n"
    
    # Create R&D user with minimal required fields
    $rndUserBody = @{
        username = 'rnd_admin'
        password = 'rnd@2024'
        role = 'R' + '&' + 'D'
    } | ConvertTo-Json
    
    $headers = @{
        'Authorization' = "Bearer $token"
        'Content-Type' = 'application/json'
    }
    
    try {
        $createResponse = Invoke-RestMethod -Uri 'http://localhost:5000/api/employees/create' -Method Post -Body $rndUserBody -Headers $headers -ContentType 'application/json'
        
        Write-Host "✅ R&D USER CREATED SUCCESSFULLY!`n"
        Write-Host "========================================"
        Write-Host "🎉 R&D PORTAL LOGIN CREDENTIALS"
        Write-Host "========================================`n"
        Write-Host "Employee ID: rnd_admin"
        Write-Host "Password:    rnd@2024"
        Write-Host "Role:        R&D`n"
        Write-Host "Login URL:   http://localhost:5173`n"
        Write-Host "========================================`n"
        
    } catch {
        $errorMessage = $_.Exception.Message
        if ($errorMessage -like "*already exists*" -or $errorMessage -like "*duplicate*") {
            Write-Host "⚠️  User already exists!`n"
            Write-Host "========================================"
            Write-Host "USE THESE CREDENTIALS:"
            Write-Host "========================================`n"
            Write-Host "Employee ID: rnd_admin"
            Write-Host "Password:    rnd@2024`n"
            Write-Host "========================================`n"
        } else {
            Write-Host "❌ Error creating user: $errorMessage`n"
        }
    }
    
} catch {
    Write-Host "❌ HR Login failed: $($_.Exception.Message)`n"
    Write-Host "Make sure the server is running on http://localhost:5000`n"
}
