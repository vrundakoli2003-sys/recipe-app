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

        stage('Start Minikube') {
            steps {
                sh '''
                    if ! minikube status >/dev/null 2>&1; then
                        minikube start
                    fi
                    kubectl config use-context minikube
                    kubectl get nodes
                '''
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                sh '''
                    # 1. Apply all static manifests from k8s/ folder
                    kubectl apply -f k8s/namespace.yaml
                    kubectl apply -f k8s/service.yaml
                    kubectl apply -f k8s/ingress.yaml

                    # 2. Apply deployment with the Docker Hub image of this build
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
                    pkill -f "[k]ubectl port-forward.*recipe-app" || true
                    sleep 2

                    JENKINS_NODE_COOKIE=dontKillMe \
                    nohup kubectl -n ${NAMESPACE} port-forward --address 0.0.0.0 \
                      svc/recipe-app 3000:80 \
                      > /tmp/recipe-port-forward.log 2>&1 &

                    sleep 5
                    curl -s -o /dev/null -w "App HTTP status: %{http_code}\\n" http://localhost:3000 || true
                '''
            }
        }
    }

    post {
        success {
            echo 'Recipe app deployed successfully! Open http://<server-ip>:3000'
        }

        failure {
            echo 'Pipeline failed. Rolling back...'
            sh '''
                kubectl -n ${NAMESPACE} rollout undo deployment/recipe-app || true
            '''
        }

        always {
            sh '''
                docker image rm ${DOCKER_IMAGE}:${IMAGE_TAG} || true
                docker logout || true
            '''
        }
    }
}
