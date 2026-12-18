---
title: 【IT技術の知見】VPC エンドポイント
description: VPC エンドポイントの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# VPC エンドポイント

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

### Amazon VPC エンドポイントとは

Amazon VPC のプライベートサブネット内のリソースが、Amazon VPC 外 (例：Amazon VPC 外 AWS リソース、他の Amazon VPC、AWS マーケットプレイスの外部サービス) に対して、リクエストを実行できるようにする。

Gateway 型と Interface 型がある。

Amazon VPC エンドポイントを使用しない場合、プライベートサブネット内からのリクエストには、Internet Gateway と AWS NAT Gateway を使用する必要がある。

![vpc_endpoint](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/vpc_endpoint.png)

<br>

### Amazon VPC エンドポイントと AWS NAT Gateway の料金比較

AWS NAT Gateway の代わりに Amazon VPC エンドポイントを使用すると、料金が少しだけ安くなる。また、Amazon VPC 外 AWS リソースとの通信がより安全になる。

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon VPC 内の Amazon EC2 は、ゲートウェイ型 VPC エンドポイントを経由して Amazon S3 に接続する。

```mermaid
flowchart LR
    subgraph vpc["Amazon VPC"]
        n1("Amazon EC2")
        n2("Amazon VPC エンドポイント（ゲートウェイ型）")
    end
    n3("Amazon S3")

    n1 <-->|ゲートウェイ型エンドポイントを経由する| n2
    n2 <-->|接続する| n3
```

### エンドポイントタイプ

#### ▼ Interface 型

サービス名は、『プライベートリンク』ともいう。

実体はプライベート IP アドレスを持つ ENI であり、ENI が AWS リソースからリクエストを受信する。

もし、このプライベート IP アドレスにプライベート DNS を紐付ける場合は、Amazon VPC の `enableDnsHostnames` オプションと `enableDnsSupport` オプションを有効化する必要がある。

> - [DNS attributes for your VPC - Amazon Virtual Private Cloud](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-dns.html#vpc-dns-support)
> - [Interface VPC Endpoint(PrivateLink)を使用してAmazon Athenaに接続する](https://zenn.dev/momota/articles/b571b763575120)

**＊リソース例＊**

Amazon S3、DynamoDB 以外のすべてのリソース

#### ▼ Gateway 型

ルートテーブルの定義に従う。

実体は Amazon VPC エンドポイントであり、Amazon VPC エンドポイントが AWS リソースからリクエストを受信する。

**＊リソース例＊**

Amazon S3、DynamoDB のみ

> - https://docs.aws.amazon.com/vpc/latest/privatelink/vpce-gateway.html
> - https://yassanabc.com/2022/02/17/%E3%80%90vpc%E3%82%A8%E3%83%B3%E3%83%89%E3%83%9D%E3%82%A4%E3%83%B3%E3%83%88%E3%80%91gateway%E5%9E%8B%E3%81%A8interface%E5%9E%8B%E3%81%AE%E9%81%95%E3%81%84%E3%80%90s3%E3%80%91/

<br>

## 03. セットアップ

### Terraformによる構築

AWS が公開する VPC Endpoints モジュールを使用し、既存の VPC に Amazon S3 向けのゲートウェイ型エンドポイントを作成する。

```terraform
module "vpc_endpoints" {
  source  = "aws-ia/vpc_endpoints/aws"
  version = "0.1.1"

  vpc_id                    = "vpc-0123456789abcdef0"
  route_table_ids           = ["rtb-0123456789abcdef0"]
  enabled_gateway_endpoints = ["s3"]
}
```

> - [aws-ia/vpc_endpoints/aws (0.1.1) - Terraform Registry](https://registry.terraform.io/modules/aws-ia/vpc_endpoints/aws/0.1.1)

<br>

## 04. VPC エンドポイントサービス

### Amazon VPC エンドポイントサービスとは

Amazon VPC エンドポイントとは異なる能力なので注意する。

Interface 型の Amazon VPC エンドポイント (プライベートリンク) を NLB に紐付けることにより、『一対多』の関係で、『異なる Amazon VPC 間』の双方向通信を可能にする。

エンドポイントのサービス名は、『`com.amazonaws.vpce.ap-northeast-1.vpce-svc-*****`』になる。

Amazon API Gateway の Amazon VPC リンクは、Amazon VPC エンドポイントサービスに相当する。

![vpc-endpoint-service](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/vpc-endpoint-service.png)

<br>

