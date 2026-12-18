---
title: 【IT技術の知見】セキュリティグループ
description: セキュリティグループの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# セキュリティグループ

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

### セキュリティグループとは

アプリケーションのクラウドパケットフィルタリング型ファイアウォール (`L2`～`L4` を防御) として働く。

リクエスト (プライベートネットワーク向き通信) では、プロトコルや受信元 IP アドレスを設定できる。

また、リクエスト (パブリックネットワーク向き通信) では、プロトコルや宛先プロトコルを設定できる。

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon EC2 のセキュリティグループは、AWS ALB からのアクセスを許可する。

```mermaid
flowchart LR
    n1("AWS ALB")
    n2("Amazon EC2")

    n1 <-->|セキュリティグループでアクセスを許可する| n2
```

<br>

## 03. セットアップ

### Terraformによる構築

AWS が公開する VPC Endpoints モジュールを使用し、インターフェース型エンドポイントと、そのセキュリティグループを作成する。

この例では、VPC の CIDR ブロックからエンドポイントへの TCP 443 番ポートの通信を許可する。

```terraform
module "vpc_endpoints" {
  source  = "aws-ia/vpc_endpoints/aws"
  version = "0.1.1"

  vpc_id                      = "vpc-0123456789abcdef0"
  subnet_ids                  = ["subnet-0123456789abcdef0"]
  enabled_interface_endpoints = ["ssm"]
}
```

> - [aws-ia/vpc_endpoints/aws (0.1.1) - Terraform Registry](https://registry.terraform.io/modules/aws-ia/vpc_endpoints/aws/0.1.1)

<br>

### セキュリティグループの設定

#### ▼ コンソール画面の場合

リクエストを許可するルールとアウトバウンドルールを設定できる。

特定のセキュリティグループに紐付けられている AWS リソースを見つけたい場合は、ENI でセキュリティグループの ID を検索する。

インスタンス ID や説明文から、いずれの AWS リソースが紐づいているか否かを確認する。

<br>

#### ▼ 送信元 IP アドレスの指定

##### ▼ セキュリティグループ ID の紐付け

許可する送信元 IP アドレスにセキュリティグループ ID を設定した場合、そのセキュリティグループが紐付けられている ENI と、この ENI に紐付けられたリソースからのトラフィックを許可できる。

リソースの IP アドレスが動的に変化する場合、有効な方法である。

> - https://docs.aws.amazon.com/vpc/latest/userguide/Amazon VPC_SecurityGroups.html#DefaultSecurityGroup

##### ▼ 自己参照

許可する送信元 IP アドレスに、自分自身のセキュリティグループ ID を設定した場合、同じセキュリティグループが紐付けられている同士で通信できるようになる。

> - https://stackoverflow.com/questions/51565372/self-referencing-aws-security-groups

<br>
