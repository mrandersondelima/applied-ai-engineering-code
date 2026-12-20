pipeline {
  agent { docker { image 'node:22' } }
  options { timeout(time: 30, unit: 'MINUTES'); disableConcurrentBuilds() }
  stages {
    stage('Tests')     { steps { sh 'npm ci && npm run lint && npm test' } }
    stage('Security')  { steps { sh 'trivy fs --exit-code 1 --severity HIGH,CRITICAL .' } }
    stage('Approval')  { when { branch 'main' } steps { input message: 'Release to production?', submitter: 'sre' } }
    stage('Deploy')    { when { branch 'main' } steps { sh './deploy.sh production' } }
  }
  post { failure { echo 'Failed: notify the team' } }
}
