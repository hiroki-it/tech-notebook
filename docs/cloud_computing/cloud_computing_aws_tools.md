---
title: 【IT技術の知見】ツール
description: ツールの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
---

# ツール

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

- Distributed Load Testing on AWS
- Instance Scheduler on AWS
- Workload Discovery on AWS
- Automated Security Response on AWS

> - https://aws.amazon.com/jp/solutions/browse-all/?solutions-all.sort-by=item.additionalFields.headline&solutions-all.sort-order=asc&awsf.Content-Type=content-type%23solution&awsf.AWS-Product%20Category

<br>

## 02. 仕組み

### AWS リソースの連携例

分散ロードテストでは、AWS LambdaがAmazon ECSのFargateタスクを起動し、テスト結果をAmazon S3に保存する。

```mermaid
flowchart LR
    n1("AWS Lambda")
    n2("Amazon ECS")
    n3("Amazon S3")

    n1 <-->|負荷テスト用の Fargate タスクを起動する| n2
    n2 <-->|負荷テスト結果をバケットに保存する| n3
```

## 03. セットアップ

### Terraformによる構築

hashicorp/aws プロバイダーから AWS 提供の CloudFormation テンプレートを使用し、Distributed Load Testing on AWS を構築する。

管理者のメールアドレスとユーザー名を指定する。

```terraform
resource "aws_cloudformation_stack" "load_testing" {
  name         = "foo-load-testing"
  template_url = "https://s3.amazonaws.com/solutions-reference/distributed-load-testing-on-aws/v4.3.6/distributed-load-testing-on-aws.template"
  capabilities = ["CAPABILITY_NAMED_IAM", "CAPABILITY_AUTO_EXPAND"]
  parameters = {
    AdminName  = "foo-admin"
    AdminEmail = "foo@example.com"
  }
}
```

> - [cloudformation_stack - Terraform Registry](https://registry.terraform.io/providers/hashicorp/aws/latest/docs/resources/cloudformation_stack)
> - [Distributed Load Testing on AWS - AWS](https://docs.aws.amazon.com/solutions/latest/distributed-load-testing-on-aws/welcome.html)

<br>

## 04. 分散負荷テスト

### Distributed Load Testing (分散ロードテスト)

#### ▼ 分散ロードテストとは

ロードテストを実施できる。

CloudFormation で作成でき、Amazon ECS Fargate を使用して、ユーザーからのリクエストを擬似的に再現できる。

> - https://d1.awsstatic.com/Solutions/ja_JP/distributed-load-testing-on-aws.pdf

#### ▼ インフラ構成

分散ロードテストは、フロントエンドの Web コンソールや API で受け付けたテストを、バックエンドの Lambda が Fargate のタスクとして実行し、その結果を DynamoDB や S3 に保存する構成である。

![distributed_load_testing](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/distributed_load_testing.png)

<br>
