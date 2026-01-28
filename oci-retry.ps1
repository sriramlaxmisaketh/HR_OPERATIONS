# ========================================
# OCI AMPERE AUTO-RETRY SCRIPT
# ========================================
# This script automatically retries creating an Ampere instance
# until one becomes available (every 60 seconds)

# YOUR OCIDs (Pre-filled)
$DISPLAY_NAME = "hr-app-server"
$COMPARTMENT_ID = "ocid1.tenancy.oc1..aaaaaaaahkfsbpqo4d6ek4rcmmkjluldv52jg644ubfid3m362tum2lto22q"
$AVAILABILITY_DOMAIN = "shob:AP-MUMBAI-1-AD-1"
$SUBNET_ID = "ocid1.subnet.oc1.ap-mumbai-1.aaaaaaaalrteg7xo7rzc5op66d3jmk7emce22ozouer5fsql3dga5thivlsa"
$IMAGE_ID = "ocid1.image.oc1.ap-mumbai-1.aaaaaaaa5pu6wlv2tqg6l4zs5wmxhfgbuiyahf66hiamlpyjgso7xpxs66ua"

# Instance config (FREE TIER MAX)
$SHAPE = "VM.Standard.A1.Flex"
$OCPUS = 4
$MEMORY_GB = 24
$BOOT_VOLUME_GB = 100

# Check if SSH key exists, generate if not
$SSH_KEY_PATH = "$HOME\.ssh\id_rsa.pub"
if (-not (Test-Path $SSH_KEY_PATH)) {
    Write-Host "Generating SSH key..." -ForegroundColor Yellow
    ssh-keygen -t rsa -b 4096 -f "$HOME\.ssh\id_rsa" -N '""' -q
}
$SSH_KEY = (Get-Content $SSH_KEY_PATH -Raw).Trim()

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  OCI AMPERE INSTANCE AUTO-RETRY SCRIPT" -ForegroundColor Cyan  
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Configuration:" -ForegroundColor White
Write-Host "  Shape: $SHAPE" -ForegroundColor Gray
Write-Host "  OCPUs: $OCPUS" -ForegroundColor Gray
Write-Host "  Memory: $MEMORY_GB GB" -ForegroundColor Gray
Write-Host "  Boot Volume: $BOOT_VOLUME_GB GB" -ForegroundColor Gray
Write-Host "  AD: $AVAILABILITY_DOMAIN" -ForegroundColor Gray
Write-Host ""
Write-Host "Retrying every 60 seconds until success..." -ForegroundColor Yellow
Write-Host "Press Ctrl+C to stop." -ForegroundColor Yellow
Write-Host ""

$attempt = 0
while ($true) {
    $attempt++
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Write-Host "[$timestamp] Attempt #$attempt - " -NoNewline
    
    try {
        $result = oci compute instance launch `
            --compartment-id $COMPARTMENT_ID `
            --availability-domain $AVAILABILITY_DOMAIN `
            --shape $SHAPE `
            --shape-config "{`"ocpus`": $OCPUS, `"memoryInGBs`": $MEMORY_GB}" `
            --display-name $DISPLAY_NAME `
            --image-id $IMAGE_ID `
            --subnet-id $SUBNET_ID `
            --boot-volume-size-in-gbs $BOOT_VOLUME_GB `
            --assign-public-ip true `
            --metadata "{`"ssh_authorized_keys`": `"$SSH_KEY`"}" `
            2>&1
        
        $resultStr = $result | Out-String
        
        if ($resultStr -match "ocid1.instance") {
            Write-Host ""
            Write-Host ""
            Write-Host "========================================" -ForegroundColor Green
            Write-Host "    SUCCESS! INSTANCE CREATED!" -ForegroundColor Green
            Write-Host "========================================" -ForegroundColor Green
            Write-Host ""
            Write-Host $resultStr
            Write-Host ""
            Write-Host "Next Steps:" -ForegroundColor Cyan
            Write-Host "1. Go to Oracle Console > Compute > Instances" -ForegroundColor White
            Write-Host "2. Wait for status to turn GREEN (Running)" -ForegroundColor White
            Write-Host "3. Copy the Public IP Address" -ForegroundColor White
            Write-Host "4. Connect: ssh -i ~/.ssh/id_rsa ubuntu@YOUR_IP" -ForegroundColor White
            Write-Host ""
            break
        }
        elseif ($resultStr -match "Out of host capacity" -or $resultStr -match "out of capacity" -or $resultStr -match "Out of capacity") {
            Write-Host "Out of capacity. Waiting 60s..." -ForegroundColor Yellow
        }
        elseif ($resultStr -match "LimitExceeded" -or $resultStr -match "limit") {
            Write-Host "Service limit reached. You may already have max resources." -ForegroundColor Red
            Write-Host $resultStr -ForegroundColor Gray
        }
        else {
            Write-Host "Error occurred:" -ForegroundColor Red
            Write-Host $resultStr -ForegroundColor Gray
        }
    }
    catch {
        Write-Host "Exception: $_" -ForegroundColor Red
    }
    
    Start-Sleep -Seconds 60
}
