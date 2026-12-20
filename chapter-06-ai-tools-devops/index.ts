// index.ts  (pulumi new aws-typescript;  pulumi preview → equivalent to terraform plan)
import * as aws from '@pulumi/aws';
const bucket = new aws.s3.BucketV2('logs', { tags: { owner: 'platform', env: 'dev' } });
new aws.s3.BucketPublicAccessBlock('logs', {
  bucket: bucket.id, blockPublicAcls: true, blockPublicPolicy: true, ignorePublicAcls: true, restrictPublicBuckets: true
});
export const name = bucket.id;
