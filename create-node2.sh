#!/bin/bash
export PATH=$PATH:/home/ubuntu/.local/bin

oci compute instance launch \
  --compartment-id ocid1.tenancy.oc1..aaaaaaaahkfsbpqo4d6ek4rcmmkjluldv52jg644ubfid3m362tum2lto22q \
  --availability-domain shob:AP-MUMBAI-1-AD-1 \
  --shape VM.Standard.E2.1.Micro \
  --display-name hr-app-node-2 \
  --image-id ocid1.image.oc1.ap-mumbai-1.aaaaaaaau7bmob3nkjigglho6guhzs3q2s32uh3c32pui5tqx3gdsg7tbbga \
  --subnet-id ocid1.subnet.oc1.ap-mumbai-1.aaaaaaaalrteg7xo7rzc5op66d3jmk7emce22ozouer5fsql3dga5thivlsa \
  --assign-public-ip true
