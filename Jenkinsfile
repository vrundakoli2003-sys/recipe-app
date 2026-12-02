pipeline {
    agent any

    environment {
        DOCKER_IMAGE   = 'vrundakoli05/recipe-app'
        IMAGE_TAG      = "${BUILD_NUMBER}"
        DOCKER_CRED_ID = 'docker-hub-credentials'
        NAMESPACE      = 'recipe-app'
    }

    stages {

        stage('Checkout Master Branch') {
            steps {
                git branch: 'master',
                    url: 'https://github.com/vrundakoli2003-sys/recipe-app.git'
            }
        }

        stage('Build Docker Image') {
            steps {
                sh '''
                    docker build -t ${DOCKER_IMAGE}:${IMAGE_TAG} .
                '''
            }
        }

        stage('Push to Docker Hub') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: "${DOCKER_CRED_ID}",
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_PASS'
                    )
                ]) {
                    sh '''
                        set +x
                        echo "$DOCKER_PASS" |
                        docker login -u "$DOCKER_USER" --password-stdin

                        docker push ${DOCKER_IMAGE}:${IMAGE_TAG}
                    '''
                }
            }
        }

        stage('Check Minikube') {
            steps {
                sh '''
                    kubectl config current-context
                    kubectl wait --for=condition=Ready node/minikube --timeout=120s
                    kubectl get nodes
                '''
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                sh '''
                    kubectl apply -f k8s/namespace.yaml
                    kubectl apply -f k8s/service.yaml

                    sed -e "s|image: recipe-app:.*|image: ${DOCKER_IMAGE}:${IMAGE_TAG}|" \
                        -e "s|imagePullPolicy: Never|imagePullPolicy: IfNotPresent|" \
                        k8s/deployment.yaml | kubectl apply -f -

                    kubectl -n ${NAMESPACE} rollout status \
                        deployment/recipe-app \
                        --timeout=180s
                '''
            }
        }

        stage('Verify Deployment') {
            steps {
                sh '''
                    kubectl -n ${NAMESPACE} get deployments
                    kubectl -n ${NAMESPACE} get pods -o wide
                    kubectl -n ${NAMESPACE} get services
                '''
            }
        }

        stage('Port Forward (Expose App)') {
            steps {
                sh '''
                    pkill -f "[k]ubectl.*port-forward.*recipe-app" || true
                    sleep 2

                    JENKINS_NODE_COOKIE=dontKillMe \
                    nohup kubectl -n ${NAMESPACE} port-forward \
                        --address 0.0.0.0 \
                        svc/recipe-app 80:80 \
                        > /tmp/recipe-port-forward.log 2>&1 &

                    code=000
                    for i in 1 2 3 4 5 6; do
                        sleep 3
                        code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:80 || true)
                        [ "$code" = "200" ] && break
                    done
                    echo "App HTTP status: $code"
                    cat /tmp/recipe-port-forward.log
                '''
            }
        }
    }

    post {
        success {
            echo 'Recipe app deployed successfully!'
            echo 'Open http://<EC2-PUBLIC-IP>'
        }

        failure {
            echo 'Pipeline failed. Check the failed stage and console output.'
        }

        always {
            sh '''
                docker image rm ${DOCKER_IMAGE}:${IMAGE_TAG} || true
                docker logout || true
            '''
        }
    }
}
