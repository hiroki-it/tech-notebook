---
title: 【IT技術の知見】Amazon SQS
description: Amazon SQSの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Amazon SQS

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

クラウドメッセージキューとして働く。

送受信の関係が一対一のプロデュース/コンシュームパターンであり、プル型の通信方式である。

AWS のクラウドメッセージブローカー (例：AWS MQ) よりも機能が少なくシンプルである。

パブリッシュ／サブスクライブ方式のシステム (例：Amazon SNS、Amazon EventBridge) とは異なりメッセージをキューイングできるが、メッセージをルーティングできない。

<table>
  <thead>
    <tr>
      <th></th>
      <th>Amazon SQS</th>
      <th>SNS</th>
      <th>EventBridge</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>処理</td>
      <td>キューイング</td>
      <td>ルーティング</td>
      <td>ルーティング</td>
    </tr>
    <tr>
      <td>通信方式</td>
      <td>プル型のプロデュース/コンシューム</td>
      <td>パブリッシュ／サブスクライブ方式</td>
      <td>パブリッシュ／サブスクライブ方式</td>
    </tr>
  </tbody>
</table>

> - https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-difference-from-amazon-mq-sns.html
> - [Amazon Kinesis Data Streams + Protocol Buffersで実現するイベント駆動アーキテクチャー - asoview! Tech Blog](https://tech.asoview.co.jp/entry/2022/04/06/102637)
> - https://docs.aws.amazon.com/decision-guides/latest/sns-or-sqs-or-eventbridge/sns-or-sqs-or-eventbridge.html
> - https://fourtheorem.com/what-can-you-do-with-eventbridge/

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon SNSからAmazon SQSのキューに配信されたメッセージは、イベントソースマッピングを通じてAWS Lambdaの関数に渡される。

```mermaid
flowchart LR
    n1("Amazon SNS")
    n2("Amazon SQS")
    n3("AWS Lambda")

    n1 <-->|メッセージをキューに配信する| n2
    n2 <-->|イベントソースマッピング経由でメッセージを渡す| n3
```

### アーキテクチャ

プロデューサーはメッセージを送信し、Amazon SQS は自身にこれを格納する。

その後、コンシューマーは Amazon SQS からメッセージを抽出し、後処理としてメッセージを削除する。

異なる VPC 間でも、メッセージキューを同期できる。

![sqs](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/sqs.jpg)

> - https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-difference-from-amazon-mq-sns.html

<br>

### プロトコル

一部の `L7` プロトコル (例：HTTP) のみをサポートしている。

一方で、一般的なメッセージプロトコル (例：AMQP、STOMP、MQTT など) はサポートしていない。

> - https://www.quora.com/Should-Amazon-SQS-have-support-for-AMQP

<br>

## 03. セットアップ

### Terraformによる構築

```terraform
# 通常キュー
module "sqs_foo" {
  source  = "terraform-aws-modules/sqs/aws"
  version = "~> 4.0"

  name = "foo"
  tags = { Environment = "dev" }

  visibility_timeout_seconds = 300
  message_retention_seconds  = 345600 # 4日
  max_message_size           = 262144 # 256KB
  delay_seconds              = 0
  receive_wait_time_seconds  = 20 # ロングポーリング

  redrive_policy = {
    deadLetterTargetArn = "arn:aws:sqs:ap-northeast-1:123456789012:foo-deadletter"
    maxReceiveCount     = 3
  }

  kms_master_key_id                 = "arn:aws:kms:ap-northeast-1:123456789012:key/11111111-2222-3333-4444-555555555555"
  kms_data_key_reuse_period_seconds = 300
}

# デッドレターキュー
# 通常キューは処理に失敗し続けた処理不可能なタスクをデッドレターキューに転送する
module "sqs_foo_deadletter" {
  source  = "terraform-aws-modules/sqs/aws"
  version = "~> 4.0"

  name                      = "foo-deadletter"
  tags                      = { Environment = "dev" }
  message_retention_seconds = 1209600 # 14日

  kms_master_key_id                 = "arn:aws:kms:ap-northeast-1:123456789012:key/11111111-2222-3333-4444-555555555555"
  kms_data_key_reuse_period_seconds = 300
}

module "kms_sqs_foo" {
  source  = "terraform-aws-modules/kms/aws"
  version = "= 3.1.0"

  aliases                 = ["sqs-foo"]
  deletion_window_in_days = 30
  enable_key_rotation     = true
  tags                    = { Environment = "dev" }

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "Default"
        Effect = "Allow"
        Principal = {
          AWS = "arn:aws:iam::123456789012:root"
        }
        Action   = "kms:*"
        Resource = "*"
      },
      {
        Sid    = "Allow SQS to use the key"
        Effect = "Allow"
        Principal = {
          Service = "sqs.amazonaws.com"
        }
        Action = [
          "kms:Decrypt",
          "kms:GenerateDataKey"
        ]
        Resource = "*"
      }
    ]
  })
}
```

## 04. キューの種類とメッセージ処理

<table>
  <thead>
    <tr>
      <th>設定項目</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>スタンダード方式</td>
      <td>サブスクライバーの取得レスポンスを待たずに、次のキューを非同期的にフォワーディングする。</td>
    </tr>
    <tr>
      <td>FIFO 方式</td>
      <td>サブスクライバーの取得レスポンスを待ち、キューを同期的にフォワーディングする。</td>
    </tr>
  </tbody>
</table>

<br>
