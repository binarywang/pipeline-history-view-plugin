// Use an agent with JDK 21, Maven 3.9 and Node.js 24 on PATH.
pipeline {
    agent any
    stages {
        stage('Verify') {
            steps {
                sh 'mvn --batch-mode --no-transfer-progress clean verify'
            }
        }
    }
    post {
        success {
            archiveArtifacts artifacts: 'target/*.hpi', fingerprint: true
        }
        always {
            junit testResults: 'target/surefire-reports/*.xml', allowEmptyResults: true
        }
    }
}
