---
title: 【IT技術の知見】マイクロサービスアーキテクチャ
description: マイクロサービスアーキテクチャの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "プラクティス集"
  - "アーキテクチャ"
---

# マイクロサービスアーキテクチャ

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

独立して開発・デプロイできる小さなサービスを組み合わせ、AWS 上でアプリケーションを構築する設計手法である。

> - [Implementing Microservices on AWS - Implementing Microservices on AWS](https://docs.aws.amazon.com/whitepapers/latest/microservices-on-aws/microservices-on-aws.html)

<br>

## 02. 仕組み

### AWS リソースの連携例

リクエスト駆動型の構成では、AWS ALBがHTTPリクエストをAmazon ECSのサービスへ転送する。

```mermaid
flowchart LR
    n1("AWS ALB")
    n2("Amazon ECS")

    n1 <-->|HTTP リクエストを転送する| n2
```

## 03. セットアップ

### Terraformによる構築

terraform-aws-modules の ECS モジュールを使用し、Fargate のマイクロサービスを配置するためのクラスターを作成する。

個々のサービスやタスク定義は別途設定する。

```terraform
module "ecs_cluster" {
  source  = "terraform-aws-modules/ecs/aws//modules/cluster"
  version = "7.6.1"

  name                       = "foo-microservices"
  cluster_capacity_providers = ["FARGATE"]
  default_capacity_provider_strategy = {
    FARGATE = {
      base = 1
    }
  }
}
```

> - [terraform-aws-modules/ecs/aws//modules/cluster (7.6.1) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/ecs/aws/7.6.1/submodules/cluster)

<br>

## 04. Amazon EKS によるリクエスト駆動型アーキテクチャ

自著『クラウドネイティブ技術とマイクロサービスアーキテクチャーのつながり』を確認する。

> - https://www.amazon.co.jp/dp/B0DRN42319

<br>

## 05. Amazon ECS によるリクエスト駆動型アーキテクチャ

### Amazon ECS によるマイクロサービスアーキテクチャ

Amazon ECS サービスをマイクロサービス単位で稼働させ、マイクロサービス間ではサービス検出を介して通信する。

<br>

### Amazon VPC 内のマイクロサービス領域

#### ▼ マルチ ECS サービス

Amazon ECS クラスターに複数の Amazon ECS サービスを作成する。

Amazon ECS サービスをマイクロサービス単位で稼働させる。

ただ、Amazon ECS によるマイクロサービスアーキテクチャはアプリとインフラの責務を分離できないため、非推奨である。

Kubernetes Cluster 上でこれを稼働させることが推奨である。

![ecs-fargate_microservices](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/ecs-fargate_microservices.png)

> - [AI-Powered Martech Solutions \| TangoCode](https://tangocode.com/2018/11/when-to-use-lambdas-vs-ecs-docker-containers/)

#### ▼ Amazon Route 53 と AWS Cloud Map によるサービス検出

AWS CloudMap を使用して、Amazon ECS タスクの宛先情報を動的に Amazon Route 53 に追加削除する。

これにより、Amazon ECS タスクは他の ECS タスクと通信できる。

![aws_ecs_service-discovery](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/aws_ecs_service-discovery.png)

> - https://practical-aws.dev/p/ecs-service-discovery/
> - https://medium.com/@toddrosner/ecs-service-discovery-1366b8a75ad6
> - [ECSのサービスディスカバリーが東京にやってきて、コンテナ間通信の実装が簡単になりました！ \| DevelopersIO](https://dev.classmethod.jp/articles/ecs-service-discovery/)
> - [Web アプリケーションにおける Amazon ECS / AWS Fargate アーキテクチャデザインパターン - builders.flash☆ - 変化を求めるデベロッパーを応援するウェブマガジン \| AWS](https://aws.amazon.com/jp/builders-flash/202409/web-app-architecture-design-pattern/)

#### ▼ Amazon ECS Service Connect によるサービス検出

Amazon ECS Service Connect では、Amazon ECS タスクの宛先情報が AWS Cloud Map に登録され、送信元の Amazon ECS タスクのサイドカーの Envoy がその宛先情報を使用して他の Amazon ECS タスクにリクエストを送信する。

![aws_ecs_service-connect](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/aws_ecs_service-connect.png)

> - [Web アプリケーションにおける Amazon ECS / AWS Fargate アーキテクチャデザインパターン - builders.flash☆ - 変化を求めるデベロッパーを応援するウェブマガジン \| AWS](https://aws.amazon.com/jp/builders-flash/202409/web-app-architecture-design-pattern/)

<br>

## 06. AWS Lambda によるイベント駆動型アーキテクチャ

### AWS Lambda によるイベント駆動型マイクロサービスアーキテクチャ

AWS Lambda をマイクロサービス単位で稼働させる。

ただ、AWS Lambda によるマイクロサービスアーキテクチャはアプリとインフラの責務を分離できないため、非推奨である。

Kubernetes Cluster 上でこれを稼働させることが推奨である。

> - [サーバーレスマイクロサービスを構築するための設計アプローチの比較 \| Amazon Web Services ブログ](https://aws.amazon.com/jp/blogs/news/comparing-design-approaches-for-building-serverless-microservices/)

<br>

### Amazon VPC 外の API ゲートウェイ領域

RESTful-API を Amazon API Gateway で構築する。

<br>

### Amazon VPC 内のマイクロサービス領域

#### ▼ ドメインサービス

マイクロサービスのドメインロジックを持つ。

> - [【初心者向け】AWS Lambda Layerの作成方法をわかりやすく解説【Python3.9】 #lambda - Qiita](https://qiita.com/__DASHi__/items/268062f0dba0e93170f2)

#### ▼ レイヤーサービス

マイクロサービスの横断的な共有ロジックを持つ。

Lambda Layer を使用し、サービスコンポーネントがレイヤーコンポーネントを読み込めるようにする。

> - [【初心者向け】AWS Lambda Layerの作成方法をわかりやすく解説【Python3.9】 #lambda - Qiita](https://qiita.com/__DASHi__/items/268062f0dba0e93170f2)

#### ▼ 認証マイクロサービス

マイクロサービスの認証ロジックを持つ。

AWS Cognito ユーザープールを使用する。

![aws_cognito_lambda](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/aws_cognito_lambda.png)

> - [API GatewayのオーソライザーにCognitoを使用してみた \| DevelopersIO](https://dev.classmethod.jp/articles/tried-using-cognito-as-api-gateway-authorizer/#toc-cognito-api-gateway)

#### ▼ 認可マイクロサービス

マイクロサービスの認可ロジックを持つ。

AWS Cognito オーソライザーを使用する。

![aws_cognito_lambda](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/aws_cognito_lambda.png)

> - [API GatewayのオーソライザーにCognitoを使用してみた \| DevelopersIO](https://dev.classmethod.jp/articles/tried-using-cognito-as-api-gateway-authorizer/#toc-cognito-api-gateway)

<br>

### Amazon VPC 内のデータベース領域

#### ▼ 永続データの場合

永続データを管理する。

リクエスト駆動型アプリケーションの場合、複数のリクエストに対して単一の DB 接続を再利用できる。

一方で、イベント駆動型アプリケーションの場合、単一リクエストに対して単一の DB 接続を使用する。

Amazon RDS には DB 接続の上限数があり、前段に Amazon RDS プロキシーがないとすぐに上限数に達してしまう。

![aws_rds-proxy_lambda](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/aws_rds-proxy_lambda.png)

> - [Lambda+RDSはアンチパターン #AWS - Qiita](https://qiita.com/teradonburi/items/86400ea82a65699672ad)

<br>

### Amazon VPC 内の L3 管理

#### ▼ public サブネット

AWS NAT Gateway を配置し、ネットワークを作成する。

#### ▼ protected サブネット

AWS Lambda を配置し、ネットワークを作成する。

#### ▼ private サブネット

Amazon RDS プロキシーと Amazon RDS を配置し、ネットワークを作成する。

<br>
