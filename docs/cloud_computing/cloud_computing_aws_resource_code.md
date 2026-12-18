---
title: 【IT技術の知見】Code兄弟
description: Code兄弟の知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Code 兄弟

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

### Code 兄弟サービス

#### ▼ CodePipeline

CodeCommit、CodeBuild、CodeDeploy を連携させて AWS に対する CI/CD パイプラインを作成する。

CodeCommit は、他のコード管理サービスで代用できる。

![code-pipeline](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/code-pipeline.png)

#### ▼ CodeCommit

コードをバージョン管理する。

#### ▼ CodeBuild

ビルドフェーズとテストフェーズを実行する。

#### ▼ CodeDeploy

デプロイフェーズを実行する。

<br>

## 02. 仕組み

### AWS リソースの連携例

AWS CodePipelineがAWS CodeBuildのビルドを開始し、生成された成果物をAmazon S3に保存する。

```mermaid
flowchart LR
    n1("AWS CodePipeline")
    n2("AWS CodeBuild")
    n3("Amazon S3")

    n1 <-->|ビルドを開始する| n2
    n2 <-->|ビルド成果物を保存する| n3
```

## 03. セットアップ

### Terraformによる構築

Cloud Posse の CodeBuild モジュールを使用し、GitHub のリポジトリにある buildspec.yml でビルドする CodeBuild プロジェクトを作成する。

CodeBuild が引き受ける IAM ロールとログ出力の権限もモジュールで作成する。

```terraform
module "codebuild" {
  source  = "cloudposse/codebuild/aws"
  version = "2.0.2"

  name               = "foo-build"
  artifact_type      = "NO_ARTIFACTS"
  source_type        = "GITHUB"
  source_location    = "https://github.com/foo-org/foo-app.git"
  buildspec          = "buildspec.yml"
  build_compute_type = "BUILD_GENERAL1_SMALL"
  build_image        = "aws/codebuild/standard:7.0"
  build_type         = "LINUX_CONTAINER"
  privileged_mode    = true
}
```

> - [cloudposse/codebuild/aws (2.0.2) - Terraform Registry](https://registry.terraform.io/modules/cloudposse/codebuild/aws/2.0.2)

<br>

## 04. CodeBuild によるビルド

### `buildspec.yml` ファイル

#### ▼ Amazon ECS の場合

Amazon ECS のために、CodeBuild の設定する。

ルートディレクトリの直下に配置しておく。

> - [Build specification reference for CodeBuild - AWS CodeBuild](https://docs.aws.amazon.com/codebuild/latest/userguide/build-spec-ref.html)
> - [Tutorial: Amazon ECS Standard Deployment with CodePipeline - AWS CodePipeline](https://docs.aws.amazon.com/codepipeline/latest/userguide/ecs-cd-pipeline.html)

コンテナをビルドする場合を示す。

コミットのハッシュ値でコンテナイメージをプッシュしたい場合、CodeBuild の設計上、`latest` タグもプッシュしておいたほうがよい。

```yaml
version: 0.2

phases:
  install:
    runtime-versions:
      docker: 18
  preBuild:
    commands:
      # Amazon ECR にログイン
      - aws ecr get-login-password --region $AWS_DEFAULT_REGION | docker login --username AWS --password-stdin ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_DEFAULT_REGION}.amazonaws.com
      # Amazon ECR の URL を CodeBuild の環境変数から作成
      - REPOSITORY_URI=${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_DEFAULT_REGION}.amazonaws.com/${IMAGE_REPO_NAME}
      # バージョンタグはコミットのハッシュ値を使用
      - COMMIT_HASH=$(echo $CODEBUILD_RESOLVED_SOURCE_VERSION | cut -c 1-7)
      # ハッシュ値だけでなく、プレフィクスに日付をつけてもよい。
      - IMAGE_TAG=${COMMIT_HASH:=latest}
  build:
    commands:
      # タグ付けしてイメージをビルド
      - docker build -t $REPOSITORY_URI:latest .
      - docker tag $REPOSITORY_URI:latest $REPOSITORY_URI:$IMAGE_TAG
  postBuild:
    commands:
      # Amazon ECR にコンテナイメージをプッシュする。
      # コミットハッシュ値のタグの前に、latest タグのコンテナイメージをプッシュしておく。
      - docker push $REPOSITORY_URI:latest
      - docker push $REPOSITORY_URI:$IMAGE_TAG
      # Amazon ECR にあるデプロイ先のコンテナイメージの情報 (imageDetail.json)
      - printf '[{"name":"hello-world","imageUri":"%s"}]' $REPOSITORY_URI:$IMAGE_TAG > imagedefinitions.json

# デプロイ対象とするビルドのアーティファクト
artifacts:
  files: imageDetail.json
```

> - https://stackoverflow.com/questions/61070900/can-codepipeline-use-a-specific-commit

<br>

## 05. CodeDeploy によるオンプレミスへのデプロイ

### 利用できるデプロイメント手法

インプレースデプロイメントを利用できる。

<br>

### インプレースデプロイメント

#### ▼ CodeDeploy エージェント

オンプレミスサーバーに CodeDeploy エージェントをインストールし、CodeDeploy エージェントにサーバー情報を登録する必要がある。

CodeDeploy と CodeDeploy エージェントは通信し、CodeDeploy エージェントが S3 バケットからソースコードの圧縮ファイルをプルする。

![code-deploy_agent](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/code-deploy_agent.png)

> - [Working with on-premises instances for CodeDeploy - AWS CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/instances-on-premises.html)
> - [CodeDeploy をオンプレミス環境で利用してみる - ようへいの日々精進XP](https://inokara.hateblo.jp/entry/2015/07/15/175955)

<br>

## 06. CodeDeploy による EC2 へのデプロイ

### 利用できるデプロイメント手法

インプレースデプロイ、ブルー/グリーンデプロイメントを利用できる。

> - [Working with deployments in CodeDeploy - AWS CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/deployments.html)

<br>

### インプレースデプロイメント

> - [What is CodeDeploy? - AWS CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/welcome.html#welcome-deployment-overview-in-place)

<br>

### ブルー/グリーンデプロイメント

> - [Create a deployment group for an EC2/On-Premises blue/green deployment (console) - AWS CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/deployment-groups-create-blue-green.html)

<br>

## 07. CodeDeploy による Lambda へのデプロイ

### 利用できるデプロイメント手法

ブルー/グリーンデプロイメントを利用できる。

> - [Working with deployments in CodeDeploy - AWS CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/deployments.html)

<br>

## 08. CodeDeploy による ECS へのデプロイ

### 利用できるデプロイメント手法

ローリングアップデート、ブルー/グリーンデプロイメントを利用できる。

> - [Working with deployments in CodeDeploy - AWS CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/deployments.html)

<br>

### ローリングアップデート

#### ▼ `imagedefinitions.json` ファイル

新しいリビジョンの Amazon ECS タスク定義を作成するために、新しいコンテナ名とイメージリポジトリ URL を定義する。

リポジトリへ事前に配置するのではなく、CI/CD パイプライン上で動的に作成するようにしたほうがよい。

```json
[
  {
    "imageUri": "<イメージリポジトリURL>", // <AWS アカウント ID>.dkr.ecr.ap-northeast-1.amazonaws.com/<イメージリポジトリ名>:latest
    "name": "<コンテナ名>"
  }
]
```

> - [Image definitions file reference - AWS CodePipeline](https://docs.aws.amazon.com/codepipeline/latest/userguide/file-reference.html#pipelines-create-image-definitions)
> - [CodeBuild/CodeDeploy/CodePipeline で ECS にデプロイする素振り - ngyukiの日記](https://ngyuki.hatenablog.com/entry/2021/04/07/043415)

<br>

### ブルー/グリーンデプロイメント

#### ▼ ブルー/グリーンデプロイメントの仕組み

![blue-green-deployment](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/blue-green-deployment.jpg)

以下の手順でデプロイする。

1. Amazon ECR のコンテナイメージを更新

2. Amazon ECS タスク定義の新しいリビジョンを作成。

3. サービスを更新。

4. AWS CodeDeploy によって、Amazon ECS タスク定義を基に、現環境 (Prod ブルー) の Amazon ECS タスクとは別に、新環境 (Test グリーン) が作成される。

   ロードバランサーの接続先を、現環境 (Prodブルー) のターゲットグループ (Primaryターゲットグループ) に加えて、新環境 (Testグリーン) にも向ける。

5. 社内から新環境 (Test グリーン) の ALB に、特定のポート番号でアクセスし、動作を確認する。

6. 動作確認で問題なければ、Console 画面からの入力で、ロードバランサーの接続先を新環境 (Test グリーン) のみに設定する。

7. 新環境 (Test グリーン) が新しい現環境としてユーザーに公開される。

8. 元の現環境 (Prod ブルー) は削除される。

> - [CodeDeploy によるECS でのBlue/Greenデプロイの話 - 電通総研 テックブログ](https://tech.isid.co.jp/entry/2022/01/11/CodeDeploy_%E3%81%AB%E3%82%88%E3%82%8BECS_%E3%81%A7%E3%81%AEBlue/Green%E3%83%87%E3%83%97%E3%83%AD%E3%82%A4%E3%81%AE%E8%A9%B1)

#### ▼ `appspec.yml` ファイル

ルートディレクトリの直下に配置しておく。仕様として、複数のコンテナをデプロイできない。

Amazon ECS タスク定義名を `<TASK_DEFINITION>` とすると、`taskdef.json` ファイルの値を元にして、新しい Amazon ECS タスク定義が自動的に代入される。

```yaml
version: 0.0

Resources:
  - TargetService:
      # 使用する AWS リソース
      Type: AWS::Amazon ECS::Service
      Properties:
        # 使用する Amazon ECS タスク定義
        TaskDefinition: "<TASK_DEFINITION>"
        # 使用するロードバランサー
        LoadBalancerInfo:
          ContainerName: "<コンテナ名>"
          ContainerPort: "80"
        PlatformVersion: "1.4.0"
```

> - [AppSpec 'resources' section (Amazon ECS and AWS Lambda deployments only) - AWS CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/reference-appspec-file-structure-resources.html)

#### ▼ `imageDetail.json` ファイル

新バージョンタグを含むイメージリポジトリ URL を、`taskdef.json` ファイルの `<IMAGE1_NAME>` へ代入するために必要である。

これはリポジトリへ事前に配置するのではなく、CI/CD パイプライン上で動的に作成するようにしたほうがよい。

> - [Image definitions file reference - AWS CodePipeline](https://docs.aws.amazon.com/codepipeline/latest/userguide/file-reference.html#file-reference-ecs-bluegreen)
> - [CodeBuild/CodeDeploy/CodePipeline で ECS にデプロイする素振り - ngyukiの日記](https://ngyuki.hatenablog.com/entry/2021/04/07/043415)

#### ▼ `taskdef.json` ファイル

デプロイされる Amazon ECS タスク定義を実装し、ルートディレクトリの直下に配置する。

CodeDeploy は、CodeBuild から渡された `imageDetail.json` ファイルを検知し、Amazon ECR からコンテナイメージを取得する。

このとき、`taskdef.json` ファイルのコンテナイメージ名を `<IMAGE1_NAME>` としておくと、`imageDetail.json` ファイルの値を元にして、新バージョンタグを含むイメージリポジトリ URL が自動的に代入される。

```json
{
  "family": "<Amazon ECSタスク定義名>",
  "requiresCompatibilities": ["FARGATE"],
  "networkMode": "awsvpc",
  "taskRoleArn": "<タスクロールのARN>",
  "executionRoleArn": "<タスク実行ロールのARN>",
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "<コンテナ名>",
      "image": "<IMAGE1_NAME>",
      "essential": "true",
      "portMappings": [
        {
          // コンテナポート
          "containerPort": 80,
          // Amazon ECS のホストのポート
          "hostPort": 80,
          "protocol": "tcp"
        }
      ],
      "secrets": [
        // データ永続化用の DB の接続情報
        {"name": "DB_HOST", "valueFrom": "/ecs/DB_HOST"},
        {"name": "DB_DATABASE", "valueFrom": "/ecs/DB_DATABASE"},
        {"name": "DB_PASSWORD", "valueFrom": "/ecs/DB_PASSWORD"},
        {"name": "DB_USERNAME", "valueFrom": "/ecs/DB_USERNAME"},
        // セッションキャッシュ用のインメモリ DB の接続情報
        {"name": "REDIS_HOST", "valueFrom": "/ecs/REDIS_HOST"},
        {"name": "REDIS_PASSWORD", "valueFrom": "/ecs/REDIS_PASSWORD"},
        {"name": "REDIS_PORT", "valueFrom": "/ecs/REDIS_PORT"}
      ],
      "logConfiguration": {
        // ログドライバー
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "<ログストリーム名>",
          // スタックトレースのログを紐付けられるように、日付で区切るようにする。
          "awslogs-datetime-format": "\\[%Y-%m-%d %H:%M:%S\\]",
          "awslogs-region": "ap-northeast-1",
          "awslogs-stream-prefix": "<ログストリーム名の接頭辞>"
        }
      }
    }
  ]
}
```

> - [CodeBuild/CodeDeploy/CodePipeline で ECS にデプロイする素振り - ngyukiの日記](https://ngyuki.hatenablog.com/entry/2021/04/07/043415)
> - [Tutorial: Create a pipeline with an Amazon ECR source and ECS-to-CodeDeploy deployment - AWS CodePipeline](https://docs.aws.amazon.com/codepipeline/latest/userguide/tutorials-ecs-ecr-codedeploy.html#tutorials-ecs-ecr-codedeploy-taskdefinition)

<br>

## 09. CodeDeploy と他のリソースとの連携

### AutoScaling グループ

> - [Integrating CodeDeploy with Amazon EC2 Auto Scaling - AWS CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/integrations-aws-auto-scaling.html)

<br>

### ALB、ELB、NLB

#### ▼ インプレースデプロイメントの場合

CodeDeploy のデプロイの途中、ターゲットグループからインスタンスを切り離すことにより、リクエストのインスタンスへのルーティングを遮断する。

そのため、デプロイ中にユーザーはアプリにリクエストできなくなる。

デプロイが正常に完了次第、ターゲットグループにインスタンスを再登録し、リクエストできる。

> - [Integrating CodeDeploy with Elastic Load Balancing - AWS CodeDeploy](https://docs.aws.amazon.com/codedeploy/latest/userguide/integrations-aws-elastic-load-balancing.html#integrations-aws-elastic-load-balancing-in-place)

<br>
