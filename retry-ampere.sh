#!/bin/bash
export PATH=$PATH:/home/ubuntu/.local/bin

echo "=========================================="
echo "  OCI AMPERE AUTO-RETRY SCRIPT"
echo "=========================================="
echo "Retrying every 60 seconds..."
echo ""

attempt=0
while true; do
    attempt=$((attempt + 1))
    timestamp=$(date "+%Y-%m-%d %H:%M:%S")
    echo -n "[$timestamp] Attempt #$attempt - "
    
    result=$(oci compute instance launch \
        --compartment-id "ocid1.tenancy.oc1..aaaaaaaahkfsbpqo4d6ek4rcmmkjluldv52jg644ubfid3m362tum2lto22q" \
        --availability-domain "shob:AP-MUMBAI-1-AD-1" \
        --shape "VM.Standard.A1.Flex" \
        --shape-config '{"ocpus": 2, "memoryInGBs": 12}' \
        --display-name "hr-app-server-1" \
        --image-id "ocid1.image.oc1.ap-mumbai-1.aaaaaaaahzcec4tjbvlvkptojwrc5zo4zazgdnwwyg5f5ayjpkreigtzwpxa" \
        --subnet-id "ocid1.subnet.oc1.ap-mumbai-1.aaaaaaaalrteg7xo7rzc5op66d3jmk7emce22ozouer5fsql3dga5thivlsa" \
        --boot-volume-size-in-gbs 100 \
        --assign-public-ip true 2>&1)
    
    if echo "$result" | grep -q "ocid1.instance"; then
        echo ""
        echo "=========================================="
        echo "  SUCCESS! INSTANCE CREATED!"
        echo "=========================================="
        echo "$result"
        echo "$result" >> ~/success.log
        curl -d "SUCCESS! Oracle Ampere Instance Created. IP Details in Console." ntfy.sh/tharun_oracle_status_secure
        break
    elif echo "$result" | grep -qi "capacity"; then
        echo "Out of capacity. Waiting..."
    else
        echo "Error occurred"
        echo "$result" >> ~/errors.log
    fi
    
    sleep 30
done
