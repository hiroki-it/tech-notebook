---
title: 【IT技術の知見】Direct Connect
description: Direct Connectの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Direct Connect

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

専用線方式の WAN として動作し、AWS 側の単一のプライベートネットワーク (Amazon VPC) と、ユーザー側のプライベートネットワーク (例：オンプレミス) の間を接続する。

専用線方式では、帯域を占有でき、ネットワーク間は安定した速度で通信できる。

注意点として、DirectConnect は、それ専用の中継 Amazon VPC 内に作成する。

![direct-connect](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/direct-connect.png)

> - [AWS認定プレミアコンサルティングパートナーのcloudpack AWSを専用線で直結する『AWS Direct Connect』を利用するためのノウハウを記したホワイトペーパーを公開 \| KDDIアイレット株式会社のプレスリリース](https://prtimes.jp/main/html/rd/p/000000050.000009999.html)

<br>

## 02. 仕組み

### AWS リソースの連携例

AWS Direct Connectのプライベート仮想インターフェースは、仮想プライベートゲートウェイを経由してAmazon VPCへトラフィックを転送する。

```mermaid
flowchart LR
    n1("AWS Direct Connect")
    subgraph vpc["Amazon VPC"]
        n2("Amazon EC2")
    end

    n1 <-->|プライベート仮想インターフェースと仮想プライベートゲートウェイを経由して転送する| n2
```

## 03. セットアップ

### Terraformによる構築

BorisLabs の Direct Connect モジュールを使用し、Direct Connect ゲートウェイを作成する。

専用線の開通、プライベート仮想インターフェースの作成、仮想プライベートゲートウェイとの関連付けは別途実施する。

```terraform
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = "ap-northeast-1"
}

module "direct_connect" {
  source  = "BorisLabs/directconnect/aws"
  version = "0.3.0"

  providers = {
    aws          = aws
    aws.accepter = aws
  }

  create_dx_gateway  = true
  dx_gateway_name    = "foo-dx-gateway"
  dx_gateway_bgp_asn = 64512
}
```

> - [BorisLabs/directconnect/aws (0.3.0) - Terraform Registry](https://registry.terraform.io/modules/BorisLabs/directconnect/aws/0.3.0)

<br>

### 専用線の接続構成

#### ▼ アタッチメント

DirectConnect と他 AWS リソースを接続する。

通信の帯域幅を設定できる。

<br>

#### ▼ DirectConnect Gateway

DirectConnect と複数のプライベートネットワーク (Amazon VPC) をアタッチメントで接続する。

TransitGateway が必要になるため、各 Amazon VPC 上にそのためのルートテーブルを作成する必要がある。

> - [AWS Direct Connect + AWS Transit Gateway - Amazon Virtual Private Cloud Connectivity Options](https://docs.aws.amazon.com/whitepapers/latest/aws-vpc-connectivity-options/aws-direct-connect-aws-transit-gateway.html)
> - https://medium.com/@datapath_io/aws-direct-connect-vs-vpn-vs-direct-connect-gateway-97900cdf7d04

<br>

## 04. 通信データの暗号化

### IPSec

AWS Site-to-Site VPN を採用する場合、 IPSec を使用してアプリケーションデータだけでなくパケットペイロード全体を暗号化できる。

> - [Encryption in AWS Direct Connect - AWS Direct Connect](https://docs.aws.amazon.com/directconnect/latest/UserGuide/encryption-in-transit.html)
> - [伝送データを暗号化しなければならない \| 日経クロステック（xTECH）](https://xtech.nikkei.com/it/article/COLUMN/20080609/307119/)

<br>

### MACsec

MACsec を有効化した場合、MACsec を使用してアプリケーションデータを暗号化できる。

> - [Encryption in AWS Direct Connect - AWS Direct Connect](https://docs.aws.amazon.com/directconnect/latest/UserGuide/encryption-in-transit.html)
> - [【毎日AWS #172 トークスクリプト】【AWSアップデート 4/1】Amazon CloudWatch Metric Streams が一般提供開始 【Announcing Amazon CloudWatch Metric Streams】 - サーバーワークスエンジニアブログ](https://blog.serverworks.co.jp/everyday-aws-172)

<br>
