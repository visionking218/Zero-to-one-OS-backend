// pipeline {
//     agent any
    
//     stages {
        
//         stage('Pull Latest Code') {
//             steps {
//                 script {
//                     // Navigate to the correct directory and pull the latest code in one step
//                     sh '''
//                         cd /home/learn-ally-backend
//                         git pull origin main
//                     '''
//                 }
//             }
//         }

//         stage('Restart Application with PM2') {
//             steps {
//                 script {
//                     // Restart the app with PM2
//                     sh '''
//                     export NVM_DIR="/var/lib/jenkins/.nvm"
//                     [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
//                     [ -s "$NVM_DIR/bash_completion" ] && . "$NVM_DIR/bash_completion"
//                     nvm use 20
//                     cd /home/learn-ally-backend
//                     yarn
//                     pm2 restart learn-ally-backend
//                     '''
//                 }
//             }
//         }
//     }
// }
